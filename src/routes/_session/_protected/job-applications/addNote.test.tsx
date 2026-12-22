import { HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import type { components } from '@/shared/api/schema.d.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_NOT_FOUND,
  ACME_PATH,
  answersAcme,
  answersJobApplications,
  LIST_HEADING,
  pageOf,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import {
  acceptsLogout,
  answersCurrentUser,
  answersRefresh,
  problemHeaders,
} from '@/test/logIn.ts';
import { expectStaysOpen, getDiscardConfirmation } from '@/test/modals.ts';
import { nextResolvedLocation } from '@/test/navigation.ts';
import {
  answersNotes,
  getNoteItems,
  INTERVIEW_NOTE,
  NOTES_PATH,
  RECRUITER_NOTE,
} from '@/test/notes.ts';
import { openOtherTab } from '@/test/otherTab.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { switchBackToTab } from '@/test/tabFocus.ts';
import { getToasts } from '@/test/toasts.ts';

type Note = components['schemas']['NoteResponse'];
type NoteRequest = components['schemas']['NoteRequest'];
type RenderRouteOptions = Parameters<typeof renderRoute>[0];
type Screen = Awaited<ReturnType<typeof renderRoute>>;

const answersList = answersJobApplications(pageOf({ content: [ACME] }));

// Keeps the Notes it is sent, as the API does.
function fakesNotesApi({ saved = [RECRUITER_NOTE] }: { saved?: Note[] } = {}) {
  const requests: NoteRequest[] = [];
  let notes = saved;
  const handlers = [
    http.get(NOTES_PATH, ({ response }) => response(200).json(notes)),
    http.post(NOTES_PATH, async ({ request, response }) => {
      const body = await request.clone().json();
      requests.push(body);
      const created = {
        id: `0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f2b0${requests.length}`,
        jobApplicationId: ACME.id,
        content: body.content,
        important: body.important ?? false,
        createdAt: '2026-12-10T08:00:00.123456Z',
        updatedAt: '2026-12-10T08:00:00.123456Z',
      };
      notes = [...notes, created];
      return response(201).json(created);
    }),
  ];
  return { requests, handlers };
}

async function renderComposer({
  handlers,
}: {
  handlers: RenderRouteOptions['handlers'];
}) {
  const screen = await renderRoute({
    url: ACME_PATH,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      ...(handlers ?? []),
      answersAcme,
      answersList,
    ],
  });
  const content = getContent(screen);
  await expect.element(content).toBeVisible();
  return { screen, content };
}

function getContent(screen: Screen) {
  return screen.getByRole('textbox', { name: 'New note' });
}

// Answers every new Note with a failure, beside one Note already there.
function refusesNote(answer: () => Response) {
  return [
    answersNotes([RECRUITER_NOTE]),
    http.post(NOTES_PATH, ({ response }) => response.untyped(answer())),
  ];
}

function getAddButton(screen: Screen) {
  return screen.getByRole('button', { name: 'Add note' });
}

async function saveNoteBehindEditModal() {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const { screen, content } = await renderComposer({
    handlers: [
      answersNotes([RECRUITER_NOTE]),
      http.post(NOTES_PATH, async ({ response }) => {
        await answerAllowed;
        return response(201).json(INTERVIEW_NOTE);
      }),
    ],
  });
  await content.fill(INTERVIEW_NOTE.content);
  await getAddButton(screen).click();
  await screen.getByRole('button', { name: 'Edit' }).click();
  const modal = screen.getByRole('dialog', { name: 'Edit job application' });
  await expect.element(modal).toBeVisible();
  allowAnswer();
  await expect.poll(() => getNoteItems(screen).all().length).toBe(2);
  return { screen, modal };
}

it.for([
  { shortcut: 'Ctrl+Enter', keys: '{Control>}{Enter}{/Control}' },
  { shortcut: 'Cmd+Enter', keys: '{Meta>}{Enter}{/Meta}' },
])(
  'saves the Note on $shortcut, shows it last with a message, and clears the box for the next one',
  async ({ keys }) => {
    const { requests, handlers } = fakesNotesApi();
    const { screen, content } = await renderComposer({ handlers });
    await content.fill('Ask about the on-call rota');

    await userEvent.keyboard(keys);

    await expect
      .element(screen.getByText('Note added', { exact: true }))
      .toBeVisible();
    const notes = getNoteItems(screen);
    expect(notes.all()).toHaveLength(2);
    await expect
      .element(notes.nth(1))
      .toMatchTextContent('Ask about the on-call rota');
    await expect.element(content).toHaveValue('');
    await expect.element(content).toHaveFocus();
    expect(requests).toEqual([
      { content: 'Ask about the on-call rota', important: false },
    ]);
  },
);

it('adds a line on Enter without saving, and sends the line break', async () => {
  const { requests, handlers } = fakesNotesApi();
  const { screen, content } = await renderComposer({ handlers });
  await content.click();

  await userEvent.keyboard('Bring:{Enter}- passport');

  await expect.element(content).toHaveValue('Bring:\n- passport');
  expect(requests).toEqual([]);

  await getAddButton(screen).click();

  await expect.poll(() => getNoteItems(screen).all().length).toBe(2);
  await expect.element(content).toHaveFocus();
  expect(requests).toEqual([
    { content: 'Bring:\n- passport', important: false },
  ]);
});

it('sends the important flag, marks the new Note important, and clears the flag', async () => {
  const { requests, handlers } = fakesNotesApi({ saved: [] });
  const { screen, content } = await renderComposer({ handlers });
  const important = screen.getByRole('checkbox', { name: 'Important' });
  await content.fill('Prepare for Friday');
  await important.click();

  await getAddButton(screen).click();

  await expect
    .element(getNoteItems(screen).getByText('Important', { exact: true }))
    .toBeVisible();
  await expect.element(important).not.toBeChecked();
  expect(requests).toEqual([
    { content: 'Prepare for Friday', important: true },
  ]);
});

it.for([
  { name: 'only whitespace', text: ' \n ', message: 'Write something first.' },
  {
    name: '2001 characters',
    text: 'a'.repeat(2001),
    message: /Use at most 2000 characters\./,
  },
])(
  'refuses $name beside the box, sending nothing',
  async ({ text, message }) => {
    const { requests, handlers } = fakesNotesApi();
    const { screen, content } = await renderComposer({ handlers });
    await content.fill(text);

    await getAddButton(screen).click();

    await expect.element(content).toHaveAccessibleDescription(message);
    await expect.element(content).toHaveAttribute('aria-invalid', 'true');
    await expect.element(content).toHaveFocus();
    expect(requests).toEqual([]);
  },
);

it('counts the characters left only near the limit, an emoji as one', async () => {
  const { handlers } = fakesNotesApi();
  const { screen, content } = await renderComposer({ handlers });
  const counter = screen
    .getByRole('region', { name: 'Notes (1)' })
    .getByRole('status');

  await content.fill('🚀'.repeat(1800));
  await expect.element(counter).toHaveTextContent('200 characters left');

  await content.fill('🚀'.repeat(1799));
  await expect.element(counter).toHaveTextContent('');

  await content.fill('🚀'.repeat(1990));
  await expect.element(counter).toHaveTextContent('10 characters left');

  await content.fill('🚀'.repeat(1999));
  await expect.element(counter).toHaveTextContent('1 character left');

  await content.fill('🚀'.repeat(2003));
  await expect
    .element(counter)
    .toHaveTextContent('3 characters over the limit');
});

it('starts the next Note afresh, with no error while it is being typed', async () => {
  const { handlers } = fakesNotesApi();
  const { screen, content } = await renderComposer({ handlers });
  await content.fill('First');
  await getAddButton(screen).click();
  await expect.element(content).toHaveValue('');

  await content.fill(' ');
  await content.fill('  ');

  await expect.element(content).toHaveValue('  ');
  await expect.element(content).not.toHaveAttribute('aria-invalid');
});

it('shows progress while saving, and saves once however often the shortcut is pressed', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let requestCount = 0;
  const { screen, content } = await renderComposer({
    handlers: [
      answersNotes([RECRUITER_NOTE]),
      http.post(NOTES_PATH, async ({ response }) => {
        requestCount += 1;
        await answerAllowed;
        return response(201).json(INTERVIEW_NOTE);
      }),
    ],
  });
  await content.fill(INTERVIEW_NOTE.content);
  await userEvent.keyboard('{Control>}{Enter}{/Control}');
  await expect.element(getAddButton(screen)).toHaveAttribute('aria-busy');
  await expect.element(getAddButton(screen)).toBeDisabled();
  await expect.element(content).toHaveAttribute('readonly');
  await expect
    .element(screen.getByRole('checkbox', { name: 'Important' }))
    .toBeDisabled();
  expect(getNoteItems(screen).all()).toHaveLength(1);

  await userEvent.keyboard('{Control>}{Enter}{/Control}');
  allowAnswer();

  await expect.element(content).toHaveValue('');
  expect(requestCount).toBe(1);
  expect(getNoteItems(screen).all()).toHaveLength(2);
});

it("shows the API's field error on the box, keeping the text", async () => {
  const { screen, content } = await renderComposer({
    handlers: refusesNote(() =>
      HttpResponse.json(
        {
          title: 'Validation failed',
          status: 400,
          detail: 'Request validation failed',
          errors: [{ field: 'content', message: 'must not be blank' }],
        } satisfies components['schemas']['BadRequestProblem'],
        { status: 400, headers: problemHeaders },
      ),
    ),
  });
  await content.fill('Call back');

  await getAddButton(screen).click();

  await expect
    .element(content)
    .toHaveAccessibleDescription('must not be blank');
  await expect.element(content).toHaveFocus();
  await expect.element(content).toHaveValue('Call back');
});

it.for([
  {
    failure: 'a 400 without field errors',
    answer: () =>
      HttpResponse.json(
        {
          title: 'Bad Request',
          status: 400,
          detail: 'Failed to read request',
        } satisfies components['schemas']['BadRequestProblem'],
        { status: 400, headers: problemHeaders },
      ),
    message: "Couldn't save the note. Try again.",
  },
  {
    failure: 'a server error',
    answer: () =>
      HttpResponse.json(SERVER_ERROR, { status: 500, headers: problemHeaders }),
    message: "Couldn't save the note. Try again.",
  },
  {
    failure: 'no answer',
    answer: () => Response.error(),
    message: "Can't reach the server. Check your connection.",
  },
])(
  'says so in the form after $failure, keeping the text, with no toast',
  async ({ answer, message }) => {
    const { screen, content } = await renderComposer({
      handlers: refusesNote(answer),
    });
    await content.fill('Call back');

    await getAddButton(screen).click();

    await expect
      .element(
        screen.getByRole('region', { name: 'Notes (1)' }).getByRole('alert'),
      )
      .toHaveTextContent(message);
    await expect.element(content).toHaveValue('Call back');
    await expect.element(getAddButton(screen)).toBeEnabled();
    expect(getToasts(screen).all()).toHaveLength(0);
  },
);

it('sends the User to the list with a message, without asking to discard, when the Job Application is gone', async () => {
  const { screen, content } = await renderComposer({
    handlers: refusesNote(() =>
      HttpResponse.json(ACME_NOT_FOUND, {
        status: 404,
        headers: problemHeaders,
      }),
    ),
  });
  await content.fill('Call back');

  await getAddButton(screen).click();

  await expect
    .element(
      screen.getByText(
        "Couldn't find that job application. It may have been deleted.",
        { exact: true },
      ),
    )
    .toBeVisible();
  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
  expect(getToasts(screen).all()).toHaveLength(1);
  expect(getDiscardConfirmation(screen).all()).toHaveLength(0);
});

it('asks before the back link leaves a half-written Note, and "Keep editing" returns to it', async () => {
  const { handlers } = fakesNotesApi();
  const { screen, content } = await renderComposer({ handlers });
  await content.fill('Half a thou');

  await screen.getByRole('link', { name: 'Back to the list' }).click();

  const confirmation = getDiscardConfirmation(screen);
  await expect.element(confirmation).toBeVisible();
  await confirmation.getByRole('button', { name: 'Keep editing' }).click();
  await expect.element(confirmation).not.toBeInTheDocument();
  await expect.element(content).toHaveValue('Half a thou');
  expect(screen.router.state.location.pathname).toBe(ACME_PATH);
});

it('follows the back link on "Discard"', async () => {
  const { handlers } = fakesNotesApi();
  const { screen, content } = await renderComposer({ handlers });
  await content.fill('Half a thou');
  await screen.getByRole('link', { name: 'Back to the list' }).click();
  const navigated = nextResolvedLocation(screen.router);

  await getDiscardConfirmation(screen)
    .getByRole('button', { name: 'Discard' })
    .click();

  expect((await navigated).href).toBe('/');
  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
});

it('asks before the browser back button leaves a half-written Note, and goes back on "Discard"', async () => {
  const { handlers } = fakesNotesApi();
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      ...handlers,
      answersAcme,
      answersList,
    ],
    shouldUseBrowserHistory: true,
  });
  await screen.getByRole('link', { name: /^Acme/ }).click();
  await getContent(screen).fill('Half a thou');

  screen.router.history.back();

  const confirmation = getDiscardConfirmation(screen);
  await expect.element(confirmation).toBeVisible();
  expect(screen.router.state.location.pathname).toBe(ACME_PATH);
  const navigated = nextResolvedLocation(screen.router);
  await confirmation.getByRole('button', { name: 'Discard' }).click();
  expect((await navigated).href).toBe('/');
});

it('leaves without asking when the box is empty again', async () => {
  const { handlers } = fakesNotesApi();
  const { screen, content } = await renderComposer({ handlers });
  await content.fill('Half a thou');
  await content.fill('');

  await screen.getByRole('link', { name: 'Back to the list' }).click();

  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  expect(getDiscardConfirmation(screen).all()).toHaveLength(0);
});

it('leaves without asking once the Job Application is deleted, whatever is in the box', async () => {
  const { handlers } = fakesNotesApi();
  const { screen, content } = await renderComposer({
    handlers: [
      ...handlers,
      http.delete('/api/job-applications/{id}', ({ response }) =>
        response(204).empty(),
      ),
    ],
  });
  await content.fill('Half a thou');
  await screen.getByRole('button', { name: 'Delete' }).click();

  await screen
    .getByRole('dialog', { name: 'Delete this job application?' })
    .getByRole('button', { name: 'Delete' })
    .click();

  await expect
    .element(
      screen.getByText('Deleted Backend Developer at Acme', { exact: true }),
    )
    .toBeVisible();
  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  expect(getDiscardConfirmation(screen).all()).toHaveLength(0);
});

it('logs out without asking, whatever is in the box', async () => {
  const { handlers } = fakesNotesApi();
  const { screen, content } = await renderComposer({
    handlers: [...handlers, acceptsLogout],
  });
  await content.fill('Half a thou');

  await screen.getByRole('button', { name: 'Log out' }).click();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  expect(getDiscardConfirmation(screen).all()).toHaveLength(0);
});

it('keeps the new Note when a refresh of the Notes asked before it was saved answers after', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let listRequestCount = 0;
  let staleAnswerCount = 0;
  const { screen, content } = await renderComposer({
    handlers: [
      http.get(NOTES_PATH, async ({ response }) => {
        listRequestCount += 1;
        if (listRequestCount > 1) {
          await answerAllowed;
          staleAnswerCount += 1;
        }
        return response(200).json([RECRUITER_NOTE]);
      }),
      http.post(NOTES_PATH, ({ response }) =>
        response(201).json(INTERVIEW_NOTE),
      ),
    ],
  });
  await content.fill(INTERVIEW_NOTE.content);
  switchBackToTab();
  await expect.poll(() => listRequestCount).toBe(2);
  await getAddButton(screen).click();
  await expect.element(content).toHaveValue('');

  allowAnswer();

  await expect.poll(() => staleAnswerCount).toBe(1);
  // Long enough for the stale answer to reach the page.
  await new Promise((resolve) => setTimeout(resolve, 200));
  await expect
    .element(getNoteItems(screen).nth(1))
    .toMatchTextContent(INTERVIEW_NOTE.content);
});

it('shows "Note added" only once the edit modal opened meanwhile has closed', async () => {
  const { screen, modal } = await saveNoteBehindEditModal();
  await expectStaysOpen(modal);
  expect(getToasts(screen).all()).toHaveLength(0);

  await modal.getByRole('button', { name: 'Cancel' }).click();

  await expect.element(getToasts(screen)).toMatchTextContent('Note added');
  expect(modal.all()).toHaveLength(0);
});

it('still holds "Note added" when the discard confirmation closes on top of the edit modal', async () => {
  const { screen, modal } = await saveNoteBehindEditModal();
  await modal.getByRole('textbox', { name: 'Company' }).fill('Acme Labs');
  await modal.getByRole('button', { name: 'Cancel' }).click();
  const confirmation = getDiscardConfirmation(screen);
  await confirmation.getByRole('button', { name: 'Keep editing' }).click();
  await expect.element(confirmation).not.toBeInTheDocument();
  await expectStaysOpen(modal);
  expect(getToasts(screen).all()).toHaveLength(0);

  await modal.getByRole('button', { name: 'Cancel' }).click();
  await confirmation.getByRole('button', { name: 'Discard' }).click();

  await expect.element(getToasts(screen)).toMatchTextContent('Note added');
  expect(modal.all()).toHaveLength(0);
});

it('shows the messages held behind the edit modal in the order they were raised', async () => {
  const otherTab = openOtherTab();
  const { screen, modal } = await saveNoteBehindEditModal();
  await expectStaysOpen(modal);
  const toasts = getToasts(screen);
  expect(toasts.all()).toHaveLength(0);

  await otherTab.logOut();

  await expect.poll(() => toasts.all().length).toBe(2);
  // The newest is on top of the stack, which lists it first.
  await expect
    .element(toasts.nth(0))
    .toMatchTextContent('You were logged out in another tab.');
  await expect.element(toasts.nth(1)).toMatchTextContent('Note added');
});
