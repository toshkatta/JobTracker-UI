import { HttpResponse } from 'msw';
import { expect, it } from 'vitest';

import type { components } from '@/shared/api/schema.d.ts';
import {
  answerServerError,
  DELETE_FAILED_MESSAGE,
  deleteJobApplication,
} from '@/test/deleteAcme.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_PATH,
  answersAcme,
  answersJobApplications,
  GLOBEX,
  LIST_HEADING,
  pageOf,
} from '@/test/jobApplications.ts';
import { answersCurrentUser, answersRefresh } from '@/test/logIn.ts';
import { deleteRecruiterNote } from '@/test/noteChanges.ts';
import {
  answersNotes,
  INTERVIEW_NOTE,
  NOTE_PATH,
  NOTES_PATH,
  RECRUITER_NOTE,
} from '@/test/notes.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { expectNoToast, expectOnlyToast } from '@/test/toasts.ts';
import { settleRequests } from '@/test/userChecks.ts';

const FLAG_TEXT = 'Has an important note';
const FLAGGED_ACME = { ...ACME, hasImportantNote: true };

type Note = components['schemas']['NoteResponse'];
type Handlers = NonNullable<Parameters<typeof renderRoute>[0]['handlers']>;
type Screen = Awaited<ReturnType<typeof renderRoute>>;

function getFlag(screen: Screen) {
  return screen.getByRole('img', { name: FLAG_TEXT, exact: true });
}

// The closed filters modal holds a checkbox with the same words.
function isTooltipShown(screen: Screen) {
  return screen
    .getByText(FLAG_TEXT, { exact: true })
    .all()
    .some((text) => text.element().checkVisibility());
}

function getAcmeCard(screen: Screen) {
  return screen.getByRole('link', { name: /^Acme/ });
}

function isAcmeFlagged(screen: Screen) {
  return getFlag(screen).all().length === 1;
}

async function renderFlaggedAcme() {
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersAcme,
      answersNotes([INTERVIEW_NOTE]),
      answersJobApplications(pageOf({ content: [FLAGGED_ACME] })),
    ],
  });
  await expect.element(getFlag(screen)).toBeVisible();
  return screen;
}

// An API whose list flags Acme while it has an important Note. A change to a
// Note is saved, and answered, only once `answerChange()` lets it.
function fakesNotes(notes: Note[]) {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let savedNotes = notes;
  const handlers = [
    http.get('/api/job-applications', ({ response }) => {
      const hasImportantNote = savedNotes.some(({ important }) => important);
      return response(200).json(
        pageOf({ content: [{ ...ACME, hasImportantNote }] }),
      );
    }),
    http.get(NOTES_PATH, ({ response }) => response(200).json(savedNotes)),
    http.post(NOTES_PATH, async ({ request, response }) => {
      const { important } = await request.json();
      await answerAllowed;
      const note = { ...INTERVIEW_NOTE, important: important === true };
      savedNotes = [...savedNotes, note];
      return response(201).json(note);
    }),
    http.put(NOTE_PATH, async ({ request, response }) => {
      const { important } = await request.json();
      await answerAllowed;
      const note = { ...RECRUITER_NOTE, important: important === true };
      savedNotes = [note];
      return response(200).json(note);
    }),
    http.delete(NOTE_PATH, async ({ response }) => {
      await answerAllowed;
      savedNotes = [];
      return response(204).empty();
    }),
  ];
  return {
    handlers,
    answerChange: allowAnswer,
  };
}

async function goBackToList(screen: Screen) {
  await screen.getByRole('link', { name: 'Back to the list' }).click();
  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
}

async function addImportantNote(screen: Screen) {
  await screen
    .getByRole('textbox', { name: 'New note' })
    .fill(INTERVIEW_NOTE.content);
  await screen.getByRole('checkbox', { name: 'Important' }).click();
  await screen.getByRole('button', { name: 'Add note' }).click();
}

async function editNoteToImportant(screen: Screen) {
  await screen.getByRole('button', { name: 'Edit note' }).click();
  const modal = screen.getByRole('dialog', { name: 'Edit note' });
  await modal.getByRole('checkbox', { name: 'Important' }).click();
  await modal.getByRole('button', { name: 'Save changes' }).click();
  await expect.element(modal).not.toBeInTheDocument();
}

function flagNote(screen: Screen) {
  return screen
    .getByRole('button', { name: 'Mark as important', exact: true })
    .click();
}

function unflagNote(screen: Screen) {
  return screen.getByRole('button', { name: 'Unmark as important' }).click();
}

const IMPORTANT_RECRUITER_NOTE = { ...RECRUITER_NOTE, important: true };

const flagging = {
  change: 'marking a Note important',
  notes: [RECRUITER_NOTE],
  changeNote: flagNote,
  isFlaggedAfter: true,
};
const unflagging = {
  change: 'unmarking the only important Note',
  notes: [IMPORTANT_RECRUITER_NOTE],
  changeNote: unflagNote,
  isFlaggedAfter: false,
};
const deleting = {
  change: 'deleting the only important Note',
  notes: [IMPORTANT_RECRUITER_NOTE],
  changeNote: deleteRecruiterNote,
  isFlaggedAfter: false,
};
const adding = {
  change: 'adding an important Note',
  notes: [],
  changeNote: addImportantNote,
  isFlaggedAfter: true,
};
const editing = {
  change: 'editing a Note to important',
  notes: [RECRUITER_NOTE],
  changeNote: editNoteToImportant,
  isFlaggedAfter: true,
};

async function renderNotes({
  notes,
  url = ACME_PATH,
  handlers = [],
}: {
  notes: Note[];
  url?: string;
  handlers?: Handlers;
}) {
  const api = fakesNotes(notes);
  const screen = await renderRoute({
    url,
    handlers: [
      ...handlers,
      answersRefresh,
      answersCurrentUser,
      ...api.handlers,
      answersAcme,
    ],
  });
  return { ...api, screen };
}

it('flags only the card whose Job Application has an important Note', async () => {
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersJobApplications(pageOf({ content: [FLAGGED_ACME, GLOBEX] })),
    ],
  });
  await expect
    .element(
      screen.getByRole('heading', {
        level: 2,
        name: 'Acme Has an important note',
        exact: true,
      }),
    )
    .toBeVisible();
  await expect
    .element(
      screen.getByRole('heading', { level: 2, name: 'Globex', exact: true }),
    )
    .toBeVisible();
  expect(getFlag(screen).all()).toHaveLength(1);
});

it('says what the flag means in a tooltip while the pointer is on it', async () => {
  const screen = await renderFlaggedAcme();

  expect(isTooltipShown(screen)).toBe(false);

  await getFlag(screen).hover();

  await expect.poll(() => isTooltipShown(screen)).toBe(true);

  await getFlag(screen).unhover();

  await expect.poll(() => isTooltipShown(screen)).toBe(false);
});

it('opens the Job Application when the flag on its card is pressed', async () => {
  const screen = await renderFlaggedAcme();

  await getFlag(screen).click();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe(ACME_PATH);
});

it.for([flagging, unflagging, deleting, adding, editing])(
  'shows whether there is an important Note back on the list after $change',
  async ({ notes, changeNote, isFlaggedAfter }) => {
    const { screen, answerChange } = await renderNotes({ notes, url: '/' });
    answerChange();
    await expect.poll(() => isAcmeFlagged(screen)).toBe(!isFlaggedAfter);
    await getAcmeCard(screen).click();
    await changeNote(screen);

    await goBackToList(screen);

    await expect.poll(() => isAcmeFlagged(screen)).toBe(isFlaggedAfter);
    await expect.element(getAcmeCard(screen)).toBeVisible();
  },
);

it.for([flagging, unflagging, deleting])(
  'shows whether there is an important Note when the request for $change is answered only after the list has loaded',
  async ({ notes, changeNote, isFlaggedAfter }) => {
    const { screen, answerChange } = await renderNotes({ notes });
    await changeNote(screen);
    await goBackToList(screen);
    await expect.element(getAcmeCard(screen)).toBeVisible();
    expect(isAcmeFlagged(screen)).toBe(!isFlaggedAfter);

    answerChange();

    await expect.poll(() => isAcmeFlagged(screen)).toBe(isFlaggedAfter);
    await expect.element(getAcmeCard(screen)).toBeVisible();
  },
);

it("shows the flag when a Note's request is answered while the list loads for the first time", async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let isFirstRequest = true;
  const { screen, answerChange } = await renderNotes({
    notes: [RECRUITER_NOTE],
    handlers: [
      http.get('/api/job-applications', async ({ response }) => {
        if (!isFirstRequest) {
          return undefined;
        }
        isFirstRequest = false;
        await answerAllowed;
        return response(200).json(pageOf({ content: [ACME] }));
      }),
    ],
  });
  await flagNote(screen);
  await goBackToList(screen);
  await expect.poll(() => isFirstRequest).toBe(false);

  answerChange();
  await expect.element(getFlag(screen)).toBeVisible();

  // The first load's answer, from before the change, comes after the reload's.
  allowAnswer();
  await settleRequests();
  expect(isAcmeFlagged(screen)).toBe(true);
});

it("shows the flag when a new Note's request is answered after deleting its Job Application has failed", async () => {
  const { screen, answerChange } = await renderNotes({
    notes: [],
    handlers: [
      http.delete('/api/job-applications/{id}', ({ response }) =>
        response.untyped(answerServerError()),
      ),
    ],
  });
  await addImportantNote(screen);
  await deleteJobApplication(screen);
  await expectOnlyToast({ screen, message: DELETE_FAILED_MESSAGE });
  await expect.element(getAcmeCard(screen)).toBeVisible();
  expect(isAcmeFlagged(screen)).toBe(false);

  answerChange();

  await expect.element(getFlag(screen)).toBeVisible();
});

it("keeps the cards, and says nothing, when the reload after a Note's request fails", async () => {
  let isListFailing = false;
  let failedRequestCount = 0;
  const { screen, answerChange } = await renderNotes({
    notes: [RECRUITER_NOTE],
    handlers: [
      http.get('/api/job-applications', ({ response }) => {
        if (!isListFailing) {
          return undefined;
        }
        failedRequestCount += 1;
        return response.untyped(answerServerError());
      }),
    ],
  });
  await flagNote(screen);
  await goBackToList(screen);
  const card = getAcmeCard(screen);
  await expect.element(card).toBeVisible();
  isListFailing = true;

  answerChange();

  await expect.poll(() => failedRequestCount).toBe(1);
  await expectNoToast(screen);
  await expect.element(card).toBeVisible();
  expect(screen.getByRole('alert').all()).toHaveLength(0);
});

it('shows the flag when a Note is saved but its request fails', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let isSaved = false;
  const { screen } = await renderNotes({
    notes: [RECRUITER_NOTE],
    handlers: [
      http.get('/api/job-applications', ({ response }) =>
        response(200).json(
          pageOf({ content: [isSaved ? FLAGGED_ACME : ACME] }),
        ),
      ),
      http.put(NOTE_PATH, async ({ response }) => {
        await answerAllowed;
        isSaved = true;
        return response.untyped(HttpResponse.error());
      }),
    ],
  });
  await flagNote(screen);
  await goBackToList(screen);
  await expect.element(getAcmeCard(screen)).toBeVisible();
  expect(isAcmeFlagged(screen)).toBe(false);

  allowAnswer();

  await expect.element(getFlag(screen)).toBeVisible();
});
