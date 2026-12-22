import { expect, it } from 'vitest';

import type { components } from '@/shared/api/schema.d.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import { ACME, LIST_HEADING, SERVER_ERROR } from '@/test/jobApplications.ts';
import { answerProblem } from '@/test/logIn.ts';
import { deleteRecruiterNote } from '@/test/noteChanges.ts';
import {
  getNote,
  INTERVIEW_NOTE,
  NOTE_PATH,
  NOTES_PATH,
  RECRUITER_NOTE,
} from '@/test/notes.ts';
import { renderAcmeNotes } from '@/test/renderAcmeNotes.ts';
import type { renderRoute } from '@/test/renderRoute.tsx';
import { switchBackToTab } from '@/test/tabFocus.ts';
import { getToasts } from '@/test/toasts.ts';

type Note = components['schemas']['NoteResponse'];
type Screen = Awaited<ReturnType<typeof renderRoute>>;

// Long enough for a request, or its answer, to get through.
const SETTLE_MS = 200;
const SAVED_AT = '2026-12-10T08:05:00.654321Z';
const NEW_NOTE_CONTENT = 'Send the signed offer';
const EDITED_CONTENT = 'Grace from recruiting called';

const ADDED_ELSEWHERE_NOTE = {
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f2a04',
  jobApplicationId: ACME.id,
  content: 'Added in another tab',
  important: false,
  createdAt: '2026-12-08T09:00:00Z',
  updatedAt: '2026-12-08T09:00:00Z',
} satisfies Note;

// Keeps the Notes as the API does. A held reload still answers with the list as
// it was when asked.
function fakesNotesApi() {
  const firstReload = holdsAnswer();
  const nextReload = holdsAnswer();
  let notes: Note[] = [RECRUITER_NOTE, INTERVIEW_NOTE];
  let listRequestCount = 0;
  let listAnswerCount = 0;
  let saveAnswerAllowed = Promise.resolve();
  let saveAnswerCount = 0;
  let isFailingNextReload = false;
  const handlers = [
    http.get(NOTES_PATH, async ({ response }) => {
      listRequestCount += 1;
      const isFirstReload = listRequestCount === 2;
      const isNextReload = listRequestCount > 2;
      const notesWhenAsked = notes;
      if (isFirstReload) {
        await firstReload.answerAllowed;
      }
      if (isNextReload) {
        await nextReload.answerAllowed;
      }
      listAnswerCount += 1;
      if (isNextReload && isFailingNextReload) {
        return response.untyped(answerProblem(SERVER_ERROR));
      }
      return response(200).json(notesWhenAsked);
    }),
    http.post(NOTES_PATH, async ({ request, response }) => {
      const { content, important } = await request.clone().json();
      const created = {
        id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f2a05',
        jobApplicationId: ACME.id,
        content,
        important: important ?? false,
        createdAt: SAVED_AT,
        updatedAt: SAVED_AT,
      };
      notes = [...notes, created];
      return response(201).json(created);
    }),
    http.put(NOTE_PATH, async ({ request, response }) => {
      const { content, important } = await request.clone().json();
      const saved = {
        ...RECRUITER_NOTE,
        content,
        important: important ?? false,
        updatedAt: SAVED_AT,
      };
      notes = notes.map((note) => (note.id === saved.id ? saved : note));
      await saveAnswerAllowed;
      saveAnswerCount += 1;
      return response(200).json(saved);
    }),
    http.delete(NOTE_PATH, ({ params, response }) => {
      notes = notes.filter(({ id }) => id !== params.noteId);
      return response(204).empty();
    }),
  ];
  return {
    handlers,
    addNoteElsewhere: () => {
      notes = [...notes, ADDED_ELSEWHERE_NOTE];
    },
    getListRequestCount: () => listRequestCount,
    getListAnswerCount: () => listAnswerCount,
    getSaveAnswerCount: () => saveAnswerCount,
    holdSaveAnswer: () => {
      const { answerAllowed, allowAnswer } = holdsAnswer();
      saveAnswerAllowed = answerAllowed;
      return allowAnswer;
    },
    answerFirstReload: firstReload.allowAnswer,
    answerNextReload: nextReload.allowAnswer,
    failNextReload: () => {
      isFailingNextReload = true;
      nextReload.allowAnswer();
    },
  };
}

async function renderDuringReload() {
  const { handlers, ...api } = fakesNotesApi();
  const screen = await renderAcmeNotes({ handlers });
  api.addNoteElsewhere();
  switchBackToTab();
  await expect.poll(api.getListRequestCount).toBe(2);
  return { screen, ...api };
}

function waitToSettle() {
  return new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
}

async function flagRecruiterNote(screen: Screen) {
  await getNote({ screen, content: RECRUITER_NOTE.content })
    .getByRole('button', { name: 'Mark as important', exact: true })
    .click();
}

async function expectFlagSaved(screen: Screen) {
  const note = getNote({ screen, content: RECRUITER_NOTE.content });
  await expect.element(note.getByText(/updated/)).toBeVisible();
  await expect
    .element(note.getByRole('button', { name: 'Unmark as important' }))
    .toBeEnabled();
}

async function addNote(screen: Screen) {
  await screen
    .getByRole('textbox', { name: 'New note' })
    .fill(NEW_NOTE_CONTENT);
  await screen.getByRole('button', { name: 'Add note' }).click();
}

async function expectNoteAdded(screen: Screen) {
  await expect
    .element(getNote({ screen, content: NEW_NOTE_CONTENT }))
    .toBeVisible();
}

async function editRecruiterNote(screen: Screen) {
  await getNote({ screen, content: RECRUITER_NOTE.content })
    .getByRole('button', { name: 'Edit note' })
    .click();
  const modal = screen.getByRole('dialog', { name: 'Edit note' });
  await modal.getByRole('textbox', { name: 'Note' }).fill(EDITED_CONTENT);
  await modal.getByRole('button', { name: 'Save changes' }).click();
}

async function expectNoteEdited(screen: Screen) {
  await expect
    .element(getNote({ screen, content: EDITED_CONTENT }))
    .toBeVisible();
}

// The toast tells a Note taken off the list from one hidden while it deletes.
async function expectNoteDeleted(screen: Screen) {
  await expect.element(getToasts(screen)).toMatchTextContent('Note deleted');
  await expect
    .element(getNote({ screen, content: RECRUITER_NOTE.content }))
    .not.toBeInTheDocument();
}

const CHANGES = [
  {
    change: 'a flag is saved',
    save: flagRecruiterNote,
    expectSaved: expectFlagSaved,
  },
  { change: 'a Note is added', save: addNote, expectSaved: expectNoteAdded },
  {
    change: 'a Note is edited',
    save: editRecruiterNote,
    expectSaved: expectNoteEdited,
  },
  {
    change: 'a Note is deleted',
    save: deleteRecruiterNote,
    expectSaved: expectNoteDeleted,
  },
];

it.for(CHANGES)(
  'keeps the change, and shows a Note added elsewhere, when $change during the reload that would have brought it',
  async ({ save, expectSaved }) => {
    const {
      screen,
      getListRequestCount,
      getListAnswerCount,
      answerFirstReload,
      answerNextReload,
    } = await renderDuringReload();

    await save(screen);

    await expect.poll(getListRequestCount).toBe(3);
    await expectSaved(screen);
    answerFirstReload();
    await expect.poll(getListAnswerCount).toBe(2);
    await waitToSettle();
    await expectSaved(screen);
    answerNextReload();
    await expect
      .element(getNote({ screen, content: ADDED_ELSEWHERE_NOTE.content }))
      .toBeVisible();
    await expectSaved(screen);
    expect(getListRequestCount()).toBe(3);
  },
);

it.for(CHANGES)(
  'keeps the Notes on screen when $change during a reload and the next one fails',
  async ({ save, expectSaved }) => {
    const { screen, getListRequestCount, getListAnswerCount, failNextReload } =
      await renderDuringReload();
    await save(screen);
    await expect.poll(getListRequestCount).toBe(3);

    failNextReload();

    await expect.poll(getListAnswerCount).toBe(2);
    await waitToSettle();
    await expectSaved(screen);
    await expect
      .element(getNote({ screen, content: INTERVIEW_NOTE.content }))
      .toBeVisible();
  },
);

it.for(CHANGES)(
  'asks for no list when $change with no reload under way',
  async ({ save, expectSaved }) => {
    const { handlers, getListRequestCount } = fakesNotesApi();
    const screen = await renderAcmeNotes({ handlers });

    await save(screen);

    await expectSaved(screen);
    await waitToSettle();
    expect(getListRequestCount()).toBe(1);
  },
);

it('keeps a saved flag when the User leaves before the save is answered and an older reload answers last', async () => {
  const {
    screen,
    holdSaveAnswer,
    getSaveAnswerCount,
    getListRequestCount,
    getListAnswerCount,
    answerFirstReload,
    answerNextReload,
  } = await renderDuringReload();
  const answerSave = holdSaveAnswer();
  await flagRecruiterNote(screen);
  await screen.getByRole('link', { name: 'Back to the list' }).click();
  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  answerSave();
  await expect.poll(getSaveAnswerCount).toBe(1);
  await waitToSettle();
  answerFirstReload();
  await expect.poll(getListAnswerCount).toBe(2);
  await waitToSettle();

  await screen.getByRole('link', { name: /^Acme/ }).click();

  await expect.poll(getListRequestCount).toBe(3);
  // The next reload is still unanswered, so the page shows the cached list.
  await expectFlagSaved(screen);
  answerNextReload();
  await expect
    .element(getNote({ screen, content: ADDED_ELSEWHERE_NOTE.content }))
    .toBeVisible();
  await expectFlagSaved(screen);
});
