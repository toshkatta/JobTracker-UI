import { HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import type { components } from '@/shared/api/schema.d.ts';
import { holdClosing } from '@/test/animations.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  GLOBEX,
  GLOBEX_PATH,
  LIST_HEADING,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import { answerProblem } from '@/test/logIn.ts';
import { nextResolvedLocation } from '@/test/navigation.ts';
import { fakesAcmeGone } from '@/test/noteChanges.ts';
import {
  getNoteItems,
  INTERVIEW_NOTE,
  NOTE_NOT_FOUND,
  NOTE_PATH,
  NOTES_PATH,
  RECRUITER_NOTE,
} from '@/test/notes.ts';
import { renderAcmeNotes } from '@/test/renderAcmeNotes.ts';
import type { renderRoute } from '@/test/renderRoute.tsx';
import { switchBackToTab } from '@/test/tabFocus.ts';
import { expectNoToast, getToasts } from '@/test/toasts.ts';

type Note = components['schemas']['NoteResponse'];
type Screen = Awaited<ReturnType<typeof renderRoute>>;

const ANSWER_SETTLE_MS = 200;

const OFFER_NOTE = {
  ...INTERVIEW_NOTE,
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f2a03',
  content: 'Offer by Friday',
  createdAt: '2026-12-09T10:00:00Z',
  updatedAt: '2026-12-09T10:00:00Z',
} satisfies Note;

const GONE_MESSAGE =
  "Couldn't find that job application. It may have been deleted.";

const deletesNote = http.delete(NOTE_PATH, ({ response }) =>
  response(204).empty(),
);

// Found by when the Note was written, in the test browser's time zone.
function getDeleteButton({
  screen,
  writtenAt = '3 Dec 2026, 11:15',
}: {
  screen: Screen;
  writtenAt?: string;
}) {
  return getNoteItems(screen)
    .filter({ hasText: writtenAt })
    .getByRole('button', { name: 'Delete note', exact: true });
}

function getConfirmation(screen: Screen) {
  return screen.getByRole('dialog', { name: 'Delete this note?' });
}

async function deleteNote(options: Parameters<typeof getDeleteButton>[0]) {
  await getDeleteButton(options).click();
  await getConfirmation(options.screen)
    .getByRole('button', { name: 'Delete' })
    .click();
}

async function deleteNoteWithKeyboard(screen: Screen) {
  const deleteButton = getDeleteButton({ screen });
  deleteButton.element().focus();
  await userEvent.keyboard('{Enter}');
  const confirmation = getConfirmation(screen);
  await expect
    .element(confirmation.getByRole('button', { name: 'Cancel' }))
    .toHaveFocus();
  await userEvent.tab();
  await expect
    .element(confirmation.getByRole('button', { name: 'Delete' }))
    .toHaveFocus();
  await userEvent.keyboard('{Enter}');
}

// What a card shows above its text: when it was written, and its badge.
const NOTE_CARD_TOP = /^\d+ \w+ \d{4}, \d\d:\d\d(Important)?/;

function getNoteTexts(screen: Screen) {
  return getNoteItems(screen)
    .all()
    .map((item) => item.element().textContent.replace(NOTE_CARD_TOP, ''));
}

it('asks before deleting a Note, showing the start of its text, with Cancel focused', async () => {
  const words = 'Ask about the on-call rota, the team and the salary.';
  const screen = await renderAcmeNotes({
    notes: [{ ...RECRUITER_NOTE, content: `${words}\n\n${words}` }],
  });

  await getDeleteButton({ screen }).click();

  const confirmation = getConfirmation(screen);
  await expect.element(confirmation).toBeVisible();
  await expect
    .element(confirmation)
    .toHaveAccessibleDescription(
      `“${words} Ask about the on-call rota,…” will be deleted. This can't be undone.`,
    );
  await expect
    .element(confirmation.getByRole('button', { name: 'Cancel' }))
    .toHaveFocus();
});

it.for(['Cancel', 'Close', 'Escape'])(
  'changes nothing when the User closes the confirmation with %s, and returns focus to the Delete button',
  async (way) => {
    let requestCount = 0;
    const screen = await renderAcmeNotes({
      handlers: [
        http.delete(NOTE_PATH, ({ response }) => {
          requestCount += 1;
          return response(204).empty();
        }),
      ],
    });
    const deleteButton = getDeleteButton({ screen });
    await deleteButton.click();
    const confirmation = getConfirmation(screen);
    await expect.element(confirmation).toBeVisible();

    await (way === 'Escape'
      ? userEvent.keyboard('{Escape}')
      : confirmation.getByRole('button', { name: way }).click());

    await expect.element(confirmation).not.toBeInTheDocument();
    await expect.element(deleteButton).toHaveFocus();
    expect(getNoteItems(screen).all()).toHaveLength(2);
    expect(requestCount).toBe(0);
  },
);

it.for([
  {
    left: 'other Notes are left',
    notes: [RECRUITER_NOTE, INTERVIEW_NOTE],
    title: 'Notes (1)',
    nextControl: { role: 'button', name: 'Unmark as important' },
  },
  {
    left: 'it was the last one',
    notes: [RECRUITER_NOTE],
    title: 'Notes (0)',
    nextControl: { role: 'textbox', name: 'New note' },
  },
] as const)(
  'moves focus to the "Notes" heading after a delete with the keyboard when $left, and Tab goes on from there',
  async ({ notes, title, nextControl }) => {
    const screen = await renderAcmeNotes({
      notes: [...notes],
      handlers: [deletesNote],
    });

    await deleteNoteWithKeyboard(screen);

    const heading = screen.getByRole('heading', { name: title });
    await expect.element(heading).toHaveFocus();
    await expect.element(getToasts(screen)).toMatchTextContent('Note deleted');
    await userEvent.tab();
    const next = screen.getByRole(nextControl.role, { name: nextControl.name });
    await expect.element(next).toHaveFocus();
    // From code only: Tab back passes the heading by.
    await userEvent.tab({ shift: true });
    await expect.element(next).not.toHaveFocus();
    await expect.element(heading).not.toHaveFocus();
  },
);

it('leaves focus where the User moves it while the confirmation is still closing', async () => {
  const screen = await renderAcmeNotes({ handlers: [deletesNote] });
  await getDeleteButton({ screen }).click();
  const confirmation = getConfirmation(screen);
  const { expectClosingHeld, finishClosing } = await holdClosing(confirmation);
  await confirmation.getByRole('button', { name: 'Delete' }).click();
  await expectClosingHeld();
  const newNote = screen.getByRole('textbox', { name: 'New note' });

  newNote.element().focus();
  finishClosing();

  // Shows only once the confirmation has closed, which is when focus would move.
  await expect.element(getToasts(screen)).toMatchTextContent('Note deleted');
  await expect.element(newNote).toHaveFocus();
});

it('leaves focus where the User has it when a delete fails and the Note shows again', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderAcmeNotes({
    handlers: [
      http.delete(NOTE_PATH, async ({ response }) => {
        await answerAllowed;
        return response.untyped(answerProblem(SERVER_ERROR));
      }),
    ],
  });
  await deleteNoteWithKeyboard(screen);
  await expect
    .element(screen.getByRole('heading', { name: 'Notes (1)' }))
    .toHaveFocus();
  const newNote = screen.getByRole('textbox', { name: 'New note' });
  await newNote.click();

  allowAnswer();

  await expect
    .element(getToasts(screen))
    .toMatchTextContent("Couldn't delete the note. Try again.");
  expect(getNoteItems(screen).all()).toHaveLength(2);
  await expect.element(newNote).toHaveFocus();
});

it('hides the Note before the API answers, whatever reloads the list, and says "Note deleted" once it has', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const deletedIds: string[] = [];
  let listAnswerCount = 0;
  const screen = await renderAcmeNotes({
    handlers: [
      http.get(NOTES_PATH, ({ response }) => {
        listAnswerCount += 1;
        return response(200).json([RECRUITER_NOTE, INTERVIEW_NOTE]);
      }),
      http.delete(NOTE_PATH, async ({ params, response }) => {
        deletedIds.push(params.noteId);
        await answerAllowed;
        return response(204).empty();
      }),
    ],
  });

  await deleteNote({ screen });

  await expect.element(getConfirmation(screen)).not.toBeInTheDocument();
  await expect.poll(() => deletedIds).toEqual([RECRUITER_NOTE.id]);
  expect(getNoteTexts(screen)).toEqual([INTERVIEW_NOTE.content]);
  await expect
    .element(screen.getByRole('heading', { name: 'Notes (1)' }))
    .toBeVisible();
  switchBackToTab();
  await expect.poll(() => listAnswerCount).toBe(2);
  // Long enough for the answer to reach the page.
  await new Promise((resolve) => setTimeout(resolve, ANSWER_SETTLE_MS));
  expect(getNoteTexts(screen)).toEqual([INTERVIEW_NOTE.content]);
  await expectNoToast(screen);

  allowAnswer();

  await expect.element(getToasts(screen)).toMatchTextContent('Note deleted');
  expect(getNoteTexts(screen)).toEqual([INTERVIEW_NOTE.content]);
});

it('keeps the Note gone when a reload of the list asked before the delete answers after it', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let listRequestCount = 0;
  let staleAnswerCount = 0;
  const screen = await renderAcmeNotes({
    handlers: [
      http.get(NOTES_PATH, async ({ response }) => {
        listRequestCount += 1;
        if (listRequestCount > 1) {
          await answerAllowed;
          staleAnswerCount += 1;
        }
        return response(200).json([RECRUITER_NOTE, INTERVIEW_NOTE]);
      }),
      deletesNote,
    ],
  });
  switchBackToTab();
  await expect.poll(() => listRequestCount).toBe(2);
  await deleteNote({ screen });
  await expect.element(getToasts(screen)).toMatchTextContent('Note deleted');

  allowAnswer();

  await expect.poll(() => staleAnswerCount).toBe(1);
  await new Promise((resolve) => setTimeout(resolve, ANSWER_SETTLE_MS));
  expect(getNoteTexts(screen)).toEqual([INTERVIEW_NOTE.content]);
});

it('invites the User to write a Note once the last one is deleted', async () => {
  const screen = await renderAcmeNotes({
    notes: [RECRUITER_NOTE],
    handlers: [deletesNote],
  });

  await deleteNote({ screen });

  await expect
    .element(
      screen.getByText(
        'No notes yet. Write down what happened or what to ask next.',
        { exact: true },
      ),
    )
    .toBeVisible();
  await expect.element(getToasts(screen)).toMatchTextContent('Note deleted');
});

it.for([
  {
    failure: 'a server error',
    answer: () => answerProblem(SERVER_ERROR),
    message: "Couldn't delete the note. Try again.",
  },
  {
    failure: "a 404 that doesn't say what is missing",
    answer: () => new HttpResponse(null, { status: 404 }),
    message: "Couldn't delete the note. Try again.",
  },
  {
    failure: 'no answer',
    answer: () => HttpResponse.error(),
    message: "Can't reach the server. Check your connection.",
  },
])(
  'shows the Note in its place again, with a message, when deleting it gets $failure',
  async ({ answer, message }) => {
    const screen = await renderAcmeNotes({
      handlers: [
        http.delete(NOTE_PATH, ({ response }) => response.untyped(answer())),
      ],
    });

    await deleteNote({ screen });

    await expect.element(getToasts(screen)).toMatchTextContent(message);
    expect(getNoteTexts(screen)).toEqual([
      RECRUITER_NOTE.content,
      INTERVIEW_NOTE.content,
    ]);
  },
);

it('shows only the Note that failed again, keeping what changed meanwhile', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderAcmeNotes({
    handlers: [
      http.delete(NOTE_PATH, async ({ params, response }) => {
        if (params.noteId === INTERVIEW_NOTE.id) {
          return response(204).empty();
        }
        await answerAllowed;
        return response.untyped(answerProblem(SERVER_ERROR));
      }),
      http.post(NOTES_PATH, ({ response }) => response(201).json(OFFER_NOTE)),
    ],
  });
  await deleteNote({ screen });
  await expect.poll(() => getNoteTexts(screen)).toHaveLength(1);
  await deleteNote({ screen, writtenAt: '7 Dec 2026, 17:40' });
  await expect.element(getToasts(screen)).toMatchTextContent('Note deleted');
  await screen
    .getByRole('textbox', { name: 'New note' })
    .fill(OFFER_NOTE.content);
  await screen.getByRole('button', { name: 'Add note' }).click();
  await expect.poll(() => getNoteTexts(screen)).toEqual([OFFER_NOTE.content]);

  allowAnswer();

  await expect
    .element(
      screen.getByText("Couldn't delete the note. Try again.", { exact: true }),
    )
    .toBeVisible();
  expect(getNoteTexts(screen)).toEqual([
    RECRUITER_NOTE.content,
    OFFER_NOTE.content,
  ]);
});

it('says the Note no longer exists, and refreshes the list, when it was already deleted elsewhere', async () => {
  let isDeletedElsewhere = false;
  const screen = await renderAcmeNotes({
    handlers: [
      http.get(NOTES_PATH, ({ response }) =>
        response(200).json(
          isDeletedElsewhere ? [OFFER_NOTE] : [RECRUITER_NOTE, INTERVIEW_NOTE],
        ),
      ),
      http.delete(NOTE_PATH, ({ response }) =>
        response.untyped(answerProblem(NOTE_NOT_FOUND)),
      ),
    ],
  });
  isDeletedElsewhere = true;

  await deleteNote({ screen });

  await expect
    .element(getToasts(screen))
    .toMatchTextContent('That note no longer exists.');
  await expect.poll(() => getNoteTexts(screen)).toEqual([OFFER_NOTE.content]);
});

it('sends the User to the list with a message, without asking to discard, when the Job Application is gone', async () => {
  const { handlers, answerGone } = fakesAcmeGone();
  const screen = await renderAcmeNotes({ handlers });
  await screen.getByRole('textbox', { name: 'New note' }).fill('Half a thou');
  await deleteNote({ screen });

  answerGone();

  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  await expect.element(getToasts(screen)).toMatchTextContent(GONE_MESSAGE);
  expect(getToasts(screen).all()).toHaveLength(1);
  expect(screen.router.state.location.href).toBe('/');
});

it('sends the User to the list too when they left the page and came back before the Job Application turned out gone', async () => {
  const { handlers, answerGone } = fakesAcmeGone();
  const screen = await renderAcmeNotes({ handlers });
  await deleteNote({ screen });
  await screen.getByRole('link', { name: 'Back to the list' }).click();
  await screen.getByRole('link', { name: /^Acme/ }).click();
  await expect
    .poll(() => getNoteTexts(screen))
    .toEqual([INTERVIEW_NOTE.content]);

  answerGone();

  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  await expect.element(getToasts(screen)).toMatchTextContent(GONE_MESSAGE);
});

it('drops the confirmation when the User goes to another Job Application', async () => {
  const screen = await renderAcmeNotes();
  await getDeleteButton({ screen }).click();
  await expect.element(getConfirmation(screen)).toBeVisible();

  await screen.router.navigate({ href: GLOBEX_PATH });

  await expect
    .element(screen.getByRole('heading', { level: 1, name: GLOBEX.company }))
    .toBeVisible();
  await expect.element(getConfirmation(screen)).not.toBeInTheDocument();
});

it.for([
  {
    answered: 'succeeds',
    answer: () => new HttpResponse(null, { status: 204 }),
    message: 'Note deleted',
  },
  {
    answered: 'fails',
    answer: () => answerProblem(SERVER_ERROR),
    message: "Couldn't delete the note. Try again.",
  },
])(
  'says so on the list when a delete $answered after the User left the page',
  async ({ answer, message }) => {
    const { answerAllowed, allowAnswer } = holdsAnswer();
    const screen = await renderAcmeNotes({
      handlers: [
        http.delete(NOTE_PATH, async ({ response }) => {
          await answerAllowed;
          return response.untyped(answer());
        }),
      ],
    });
    await deleteNote({ screen });
    await screen.getByRole('link', { name: 'Back to the list' }).click();
    await expect
      .element(screen.getByRole('heading', LIST_HEADING))
      .toBeVisible();
    await expectNoToast(screen);

    allowAnswer();

    await expect.element(getToasts(screen)).toMatchTextContent(message);
    expect(screen.router.state.location.href).toBe('/');
  },
);

it.for([
  { page: 'the list', href: '/', title: LIST_HEADING.name },
  {
    page: 'another Job Application',
    href: GLOBEX_PATH,
    title: GLOBEX.company,
  },
])(
  'leaves the User on $page, with no message, when a delete finds the Job Application gone after they moved there',
  async ({ href, title }) => {
    const { handlers, answerGone } = fakesAcmeGone();
    const screen = await renderAcmeNotes({ handlers });
    await deleteNote({ screen });
    const navigated = nextResolvedLocation(screen.router);
    void screen.router.navigate({ href });
    await navigated;
    const heading = screen.getByRole('heading', { level: 1, name: title });
    await expect.element(heading).toBeVisible();

    answerGone();

    await expectNoToast(screen);
    await expect.element(heading).toBeVisible();
    expect(screen.router.state.location.href).toBe(href);
  },
);
