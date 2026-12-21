import { HttpResponse } from 'msw';
import { expect, it } from 'vitest';

import { SPINNER_DELAY_MS } from '@/shared/ui/Spinner.tsx';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_NOT_FOUND,
  answersJobApplications,
  pageOf,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import {
  answersCurrentUser,
  answersRefresh,
  problemHeaders,
} from '@/test/logIn.ts';
import { answersNotes, INTERVIEW_NOTE, RECRUITER_NOTE } from '@/test/notes.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { switchBackToTab } from '@/test/tabFocus.ts';

const ACME_PATH = `/job-applications/${ACME.id}`;

const answersAcme = http.get('/api/job-applications/{id}', ({ response }) =>
  response(200).json(ACME),
);

const NOTES_PATH = '/api/job-applications/{jobApplicationId}/notes';

const NOT_FOUND_MESSAGE =
  "Couldn't find that job application. It may have been deleted.";

const answersNotesNotFound = http.get(NOTES_PATH, ({ response }) =>
  response(404).json(ACME_NOT_FOUND, { headers: problemHeaders }),
);

const answersList = answersJobApplications(pageOf({ content: [] }));

type Screen = Awaited<ReturnType<typeof renderRoute>>;

async function renderAcme({
  handlers = [],
}: {
  handlers?: Parameters<typeof renderRoute>[0]['handlers'];
}) {
  const screen = await renderRoute({
    url: ACME_PATH,
    handlers: [answersRefresh, answersCurrentUser, ...handlers, answersAcme],
  });
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();
  return screen;
}

function getNoteItems(screen: Screen) {
  return screen.getByRole('list', { name: 'Notes' }).getByRole('listitem');
}

it('lists the Notes in the order the API returns them, with how many there are', async () => {
  // Newest first, unlike the API, so sorting them here would show.
  const screen = await renderAcme({
    handlers: [answersNotes([INTERVIEW_NOTE, RECRUITER_NOTE])],
  });
  const notes = getNoteItems(screen);

  await expect
    .element(screen.getByRole('heading', { level: 2, name: 'Notes (2)' }))
    .toBeVisible();
  expect(notes.all()).toHaveLength(2);
  await expect.element(notes.nth(0)).toMatchTextContent(INTERVIEW_NOTE.content);
  await expect.element(notes.nth(1)).toMatchTextContent(RECRUITER_NOTE.content);
});

it("shows when each Note was written, in the viewer's zone", async () => {
  const screen = await renderAcme({
    handlers: [answersNotes([RECRUITER_NOTE, INTERVIEW_NOTE])],
  });
  const notes = getNoteItems(screen);

  await expect
    .element(notes.nth(0).getByText('3 Dec 2026, 11:15', { exact: true }))
    .toBeVisible();
  await expect
    .element(notes.nth(1).getByText('7 Dec 2026, 17:40', { exact: true }))
    .toBeVisible();
});

it('marks only the important Notes as important', async () => {
  const screen = await renderAcme({
    handlers: [answersNotes([RECRUITER_NOTE, INTERVIEW_NOTE])],
  });
  const notes = getNoteItems(screen);

  await expect
    .element(notes.nth(1).getByText('Important', { exact: true }))
    .toBeVisible();
  expect(
    notes.nth(0).getByText('Important', { exact: true }).all(),
  ).toHaveLength(0);
});

it('keeps the line breaks and spaces of a Note as typed', async () => {
  const content = 'Bring:\n  - passport\n\n  - signed offer';
  const screen = await renderAcme({
    handlers: [answersNotes([{ ...RECRUITER_NOTE, content }])],
  });

  // As laid out: innerText drops whitespace the page doesn't show.
  await expect
    .poll(() => {
      const note = getNoteItems(screen).element();
      return note instanceof HTMLElement ? note.innerText : '';
    })
    .toContain(content);
});

it('shows markup in a Note literally', async () => {
  const content = '<strong>Call back</strong> &amp; **thank** them';
  const screen = await renderAcme({
    handlers: [answersNotes([{ ...RECRUITER_NOTE, content }])],
  });
  const note = getNoteItems(screen);

  await expect.element(note.getByText(content, { exact: true })).toBeVisible();
  expect(note.getByRole('strong').all()).toHaveLength(0);
});

it('invites the User to add a Note when there are none', async () => {
  const screen = await renderAcme({ handlers: [answersNotes([])] });
  const section = screen.getByRole('region', { name: 'Notes (0)' });

  await expect
    .element(
      section.getByText(
        'No notes yet. Write down what happened or what to ask next.',
        { exact: true },
      ),
    )
    .toBeVisible();
  expect(section.getByRole('list').all()).toHaveLength(0);
});

it('shows the spinner once the Notes take about 300 ms to load, beside the rest of the Job Application', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let hasRequestArrived = false;
  const screen = await renderAcme({
    handlers: [
      http.get(NOTES_PATH, async ({ response }) => {
        hasRequestArrived = true;
        await answerAllowed;
        return response(200).json([RECRUITER_NOTE]);
      }),
    ],
  });
  const spinner = screen
    .getByRole('region', { name: 'Notes' })
    .getByRole('status', { name: 'Loading the notes' });
  await expect.poll(() => hasRequestArrived).toBe(true);

  expect(spinner.all()).toHaveLength(0);
  await expect
    .element(spinner, { timeout: 2 * SPINNER_DELAY_MS })
    .toBeVisible();
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();

  allowAnswer();

  await expect
    .element(getNoteItems(screen))
    .toMatchTextContent(RECRUITER_NOTE.content);
  expect(spinner.all()).toHaveLength(0);
});

it.for([
  {
    failure: 'a server error',
    answer: () => HttpResponse.json(SERVER_ERROR, { status: 500 }),
    message: "Couldn't load the notes.",
  },
  {
    failure: 'no answer',
    answer: () => Response.error(),
    message: "Can't reach the server. Check your connection.",
  },
])(
  'says so in the Notes section when loading them gets $failure, with no toast, and loads them on "Try again"',
  async ({ answer, message }) => {
    const { answerAllowed, allowAnswer } = holdsAnswer();
    let requestCount = 0;
    const screen = await renderAcme({
      handlers: [
        http.get(NOTES_PATH, async ({ response }) => {
          requestCount += 1;
          if (requestCount === 1) {
            return response.untyped(answer());
          }
          await answerAllowed;
          return response(200).json([RECRUITER_NOTE]);
        }),
      ],
    });
    const section = screen.getByRole('region', { name: 'Notes' });
    const failure = section.getByRole('alert');
    const tryAgain = section.getByRole('button', { name: 'Try again' });

    await expect.element(failure).toHaveTextContent(message);
    await expect
      .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
      .toBeVisible();
    expect(
      screen
        .getByRole('region', { name: /^Notifications/ })
        .getByRole('listitem')
        .all(),
    ).toHaveLength(0);

    await tryAgain.click();

    await expect.element(tryAgain).toHaveAttribute('aria-busy', 'true');
    await expect.element(tryAgain).toBeDisabled();

    allowAnswer();

    await expect
      .element(getNoteItems(screen))
      .toMatchTextContent(RECRUITER_NOTE.content);
    expect(failure.all()).toHaveLength(0);
  },
);

it("sends the User to the list with a message when the API doesn't find the Job Application of the Notes", async () => {
  const screen = await renderRoute({
    url: ACME_PATH,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersAcme,
      answersList,
      answersNotesNotFound,
    ],
  });

  await expect
    .element(screen.getByText(NOT_FOUND_MESSAGE, { exact: true }))
    .toBeVisible();
  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Job applications' }),
    )
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});

it('says only once that the Job Application is gone when it and its Notes are both missing on switching back to the tab', async () => {
  let isAcmeDeleted = false;
  let missingAnswerCount = 0;
  const screen = await renderAcme({
    handlers: [
      answersList,
      http.get('/api/job-applications/{id}', ({ response }) => {
        if (!isAcmeDeleted) {
          return response(200).json(ACME);
        }
        missingAnswerCount += 1;
        return response(404).json(ACME_NOT_FOUND, { headers: problemHeaders });
      }),
      http.get(NOTES_PATH, ({ response }) => {
        if (!isAcmeDeleted) {
          return response(200).json([RECRUITER_NOTE]);
        }
        missingAnswerCount += 1;
        return response(404).json(ACME_NOT_FOUND, { headers: problemHeaders });
      }),
    ],
  });
  await expect.element(getNoteItems(screen)).toBeVisible();
  isAcmeDeleted = true;

  switchBackToTab();

  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Job applications' }),
    )
    .toBeVisible();
  const messages = screen.getByText(NOT_FOUND_MESSAGE, { exact: true });
  await expect.element(messages.first()).toBeVisible();
  expect(missingAnswerCount).toBe(2);
  expect(messages.all()).toHaveLength(1);
});

it("doesn't show the Notes of a deleted Job Application again", async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let isAcmeDeleted = false;
  const screen = await renderAcme({
    handlers: [
      answersList,
      http.get(NOTES_PATH, async ({ response }) => {
        if (isAcmeDeleted) {
          await answerAllowed;
        }
        return response(200).json([RECRUITER_NOTE]);
      }),
      http.delete('/api/job-applications/{id}', ({ response }) => {
        isAcmeDeleted = true;
        return response(204).empty();
      }),
    ],
  });
  await expect.element(getNoteItems(screen)).toBeVisible();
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

  // The fake API still finds it, so only kept Notes could show before theirs
  // are answered.
  await screen.router.navigate({ href: ACME_PATH });

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();
  expect(getNoteItems(screen).all()).toHaveLength(0);

  allowAnswer();

  await expect.element(getNoteItems(screen)).toBeVisible();
});
