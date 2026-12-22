import { HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import type { components } from '@/shared/api/schema.d.ts';
import { holdClosing } from '@/test/animations.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME_PATH,
  LIST_HEADING,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import { answerProblem } from '@/test/logIn.ts';
import { expectStaysOpen, getDiscardConfirmation } from '@/test/modals.ts';
import { fakesAcmeGone } from '@/test/noteChanges.ts';
import {
  getNoteItems,
  INTERVIEW_NOTE,
  NOTE_PATH,
  NOTES_PATH,
  RECRUITER_NOTE,
} from '@/test/notes.ts';
import { renderAcmeNotes } from '@/test/renderAcmeNotes.ts';
import type { renderRoute } from '@/test/renderRoute.tsx';
import { expectNoToast, getToasts } from '@/test/toasts.ts';

// Long enough for a request, or a second toast, to get through.
const REQUEST_SETTLE_MS = 200;

type Note = components['schemas']['NoteResponse'];
type Screen = Awaited<ReturnType<typeof renderRoute>>;
type RenderRouteOptions = Parameters<typeof renderRoute>[0];

const EDITED_CONTENT = 'Ask about the on-call rota\nand the notice period';

const EDITED_NOTE = {
  ...INTERVIEW_NOTE,
  content: EDITED_CONTENT,
  important: false,
  updatedAt: '2026-12-10T08:05:00.654321Z',
} satisfies Note;

const INTERVIEW_NOTE_NOT_FOUND = {
  title: 'Note not found',
  status: 404,
  detail: `Note ${INTERVIEW_NOTE.id} not found`,
} satisfies components['schemas']['NoteNotFoundProblem'];

const UNFLAGGED_NOTE = { ...INTERVIEW_NOTE, important: false } satisfies Note;

function getInterviewNote(screen: Screen) {
  return getNoteItems(screen).nth(1);
}

function getEditButton(note: ReturnType<typeof getNoteItems>) {
  return note.getByRole('button', { name: 'Edit note', exact: true });
}

function answersEdit(answer: () => Response) {
  return http.put(NOTE_PATH, ({ response }) => response.untyped(answer()));
}

function getEditModal(screen: Screen) {
  const modal = screen.getByRole('dialog', { name: 'Edit note' });
  return {
    modal,
    content: modal.getByRole('textbox', { name: 'Note' }),
    important: modal.getByRole('checkbox', { name: 'Important' }),
    save: modal.getByRole('button', { name: 'Save changes' }),
  };
}

async function renderEditModal({
  handlers = [],
}: { handlers?: RenderRouteOptions['handlers'] } = {}) {
  const screen = await renderAcmeNotes({ handlers });
  await getEditButton(getInterviewNote(screen)).click();
  const editModal = getEditModal(screen);
  await expect.element(editModal.modal).toBeVisible();
  return { screen, ...editModal };
}

// Accepts every edit with the same saved Note, keeping what it was sent.
function acceptsEdit() {
  const requests: unknown[] = [];
  const handler = http.put(NOTE_PATH, async ({ params, request, response }) => {
    requests.push({ noteId: params.noteId, body: await request.json() });
    return response(200).json(EDITED_NOTE);
  });
  return { requests, handler };
}

// The other Note changes too, so a test can tell that the list was refreshed.
function fakesInterviewNoteGone() {
  let isDeletedElsewhere = false;
  const handlers = [
    http.get(NOTES_PATH, ({ response }) =>
      response(200).json(
        isDeletedElsewhere
          ? [{ ...RECRUITER_NOTE, content: 'Changed elsewhere too' }]
          : [RECRUITER_NOTE, INTERVIEW_NOTE],
      ),
    ),
    answersEdit(() => answerProblem(INTERVIEW_NOTE_NOT_FOUND)),
  ];
  return {
    handlers,
    deleteElsewhere: () => {
      isDeletedElsewhere = true;
    },
  };
}

it('opens the edit modal filled in with the Note, leaving the URL as it was', async () => {
  const { screen, content, important } = await renderEditModal();

  await expect.element(content).toHaveValue(INTERVIEW_NOTE.content);
  await expect.element(important).toBeChecked();
  expect(screen.router.state.location.href).toBe(ACME_PATH);
});

it('saves the whole Note, shows it updated in its place, and says "Note saved" once the modal has closed', async () => {
  const { requests, handler } = acceptsEdit();
  const { screen, modal, content, important, save } = await renderEditModal({
    handlers: [handler],
  });
  await content.fill(EDITED_CONTENT);
  await important.click();

  await save.click();

  await expect.element(getToasts(screen)).toMatchTextContent('Note saved');
  expect(modal.all()).toHaveLength(0);
  expect(requests).toEqual([
    {
      noteId: INTERVIEW_NOTE.id,
      body: { content: EDITED_CONTENT, important: false },
    },
  ]);
  const notes = getNoteItems(screen);
  await expect.element(notes.nth(0)).toMatchTextContent(RECRUITER_NOTE.content);
  await expect
    .element(notes.nth(1))
    .toMatchTextContent('and the notice period');
  await expect
    .element(notes.nth(1))
    .toMatchTextContent('7 Dec 2026, 17:40 · updated 10 Dec 2026, 10:05');
  await expect
    .element(notes.nth(1).getByRole('button', { name: 'Mark as important' }))
    .toBeVisible();
  await expect.element(getEditButton(notes.nth(1))).toHaveFocus();
});

it('saves on Ctrl+Enter, and adds a line on Enter', async () => {
  const { requests, handler } = acceptsEdit();
  const { screen, content } = await renderEditModal({ handlers: [handler] });
  await content.fill('First line');

  await userEvent.keyboard('{Enter}second line');
  await expect.element(content).toHaveValue('First line\nsecond line');
  await userEvent.keyboard('{Control>}{Enter}{/Control}');

  await expect.element(getToasts(screen)).toMatchTextContent('Note saved');
  expect(requests).toEqual([
    {
      noteId: INTERVIEW_NOTE.id,
      body: { content: 'First line\nsecond line', important: true },
    },
  ]);
});

it('closes without sending anything or showing a toast when nothing changed', async () => {
  const { requests, handler } = acceptsEdit();
  const { screen, modal, content, save } = await renderEditModal({
    handlers: [handler],
  });
  await content.fill('Something else');
  await content.fill(INTERVIEW_NOTE.content);

  await save.click();

  await expect.element(modal).not.toBeInTheDocument();
  await expectNoToast(screen);
  expect(requests).toEqual([]);
});

it('asks before closing with unsaved changes, and "Keep editing" returns to them', async () => {
  const { screen, modal, content } = await renderEditModal();
  await content.fill(EDITED_CONTENT);

  await userEvent.keyboard('{Escape}');

  const confirmation = getDiscardConfirmation(screen);
  await confirmation.getByRole('button', { name: 'Keep editing' }).click();
  await expect.element(confirmation).not.toBeInTheDocument();
  await expectStaysOpen(modal);
  await expect.element(content).toHaveValue(EDITED_CONTENT);
});

it('leaves the Note as it was on "Discard", and opens with its saved text again', async () => {
  const { screen, modal, content, important } = await renderEditModal();
  await content.fill(EDITED_CONTENT);
  await important.click();
  await modal.getByRole('button', { name: 'Cancel' }).click();

  await getDiscardConfirmation(screen)
    .getByRole('button', { name: 'Discard' })
    .click();

  await expect.element(modal).not.toBeInTheDocument();
  const note = getInterviewNote(screen);
  await expect.element(note).toMatchTextContent(INTERVIEW_NOTE.content);
  await getEditButton(note).click();
  await expect.element(content).toHaveValue(INTERVIEW_NOTE.content);
  await expect.element(important).toBeChecked();
});

it('refuses a Note of only spaces, sending nothing', async () => {
  const { requests, handler } = acceptsEdit();
  const { modal, content, save } = await renderEditModal({
    handlers: [handler],
  });
  await content.fill('   ');

  await save.click();

  await expect
    .element(content)
    .toHaveAccessibleDescription('Write something first.');
  await expect.element(content).toHaveFocus();
  await expectStaysOpen(modal);
  expect(requests).toEqual([]);
});

it('shows progress while saving, when the form can be neither changed nor closed', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const { modal, content, important, save } = await renderEditModal({
    handlers: [
      http.put(NOTE_PATH, async ({ response }) => {
        await answerAllowed;
        return response(200).json(EDITED_NOTE);
      }),
    ],
  });
  await content.fill(EDITED_CONTENT);

  await save.click();

  await expect.element(save).toBeDisabled();
  await expect.element(save).toHaveAttribute('aria-busy', 'true');
  await expect.element(content).toHaveAttribute('readonly');
  await expect.element(important).toBeDisabled();
  await userEvent.keyboard('{Escape}');
  await expectStaysOpen(modal);
  allowAnswer();
  await expect.element(modal).not.toBeInTheDocument();
});

it("shows the API's field error on the text, keeping it", async () => {
  const { modal, content, save } = await renderEditModal({
    handlers: [
      answersEdit(() =>
        answerProblem({
          title: 'Validation failed',
          status: 400,
          detail: 'Request validation failed',
          errors: [{ field: 'content', message: 'must not be blank' }],
        } satisfies components['schemas']['BadRequestProblem']),
      ),
    ],
  });
  await content.fill(EDITED_CONTENT);

  await save.click();

  await expect
    .element(content)
    .toHaveAccessibleDescription('must not be blank');
  await expect.element(content).toHaveFocus();
  await expectStaysOpen(modal);
  await expect.element(content).toHaveValue(EDITED_CONTENT);
});

it.for([
  {
    failure: 'a server error',
    answer: () => answerProblem(SERVER_ERROR),
    message: "Couldn't save the note. Try again.",
  },
  {
    failure: 'no answer',
    answer: () => HttpResponse.error(),
    message: "Can't reach the server. Check your connection.",
  },
])(
  'says so in the modal, keeping the text, when saving gets $failure',
  async ({ answer, message }) => {
    const { screen, modal, content, save } = await renderEditModal({
      handlers: [answersEdit(answer)],
    });
    await content.fill(EDITED_CONTENT);

    await save.click();

    await expect.element(modal.getByRole('alert')).toMatchTextContent(message);
    await expectStaysOpen(modal);
    await expect.element(content).toHaveValue(EDITED_CONTENT);
    expect(getToasts(screen).all()).toHaveLength(0);
  },
);

it('says the Note no longer exists once the modal has closed, and refreshes the list, when it was deleted elsewhere', async () => {
  const { handlers, deleteElsewhere } = fakesInterviewNoteGone();
  const { screen, modal, content, save } = await renderEditModal({ handlers });
  await content.fill(EDITED_CONTENT);
  deleteElsewhere();

  await save.click();

  await expect
    .element(getToasts(screen))
    .toMatchTextContent('That note no longer exists.');
  expect(modal.all()).toHaveLength(0);
  await expect
    .element(getNoteItems(screen))
    .toMatchTextContent('Changed elsewhere too');
});

it('moves focus to the "Notes" heading once the modal has closed when the Note was deleted elsewhere', async () => {
  const { handlers, deleteElsewhere } = fakesInterviewNoteGone();
  const { screen, modal, content } = await renderEditModal({ handlers });
  await content.fill(EDITED_CONTENT);
  deleteElsewhere();

  await userEvent.keyboard('{Control>}{Enter}{/Control}');

  await expect.element(modal).not.toBeInTheDocument();
  await expect
    .element(screen.getByRole('heading', { name: 'Notes (1)' }))
    .toHaveFocus();
});

it('sends the User to the list with a message, without asking to discard, when the Job Application is gone', async () => {
  const { handlers, answerGone } = fakesAcmeGone();
  const { screen, modal, content, save } = await renderEditModal({ handlers });
  await content.fill(EDITED_CONTENT);
  await save.click();

  answerGone();

  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  await expect
    .element(getToasts(screen))
    .toMatchTextContent(
      "Couldn't find that job application. It may have been deleted.",
    );
  expect(getToasts(screen).all()).toHaveLength(1);
  expect(modal.all()).toHaveLength(0);
  expect(getDiscardConfirmation(screen).all()).toHaveLength(0);
  expect(screen.router.state.location.href).toBe('/');
});

it("sends the edit only once the Note's flag, still saving when it was made, is answered", async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const bodies: unknown[] = [];
  const screen = await renderAcmeNotes({
    handlers: [
      http.put(NOTE_PATH, async ({ request, response }) => {
        bodies.push(await request.json());
        if (bodies.length > 1) {
          return response(200).json(EDITED_NOTE);
        }
        await answerAllowed;
        return response(200).json(UNFLAGGED_NOTE);
      }),
    ],
  });
  const note = getInterviewNote(screen);
  await note.getByRole('button', { name: 'Unmark as important' }).click();
  await getEditButton(note).click();
  const { modal, content, important, save } = getEditModal(screen);
  await expect.element(important).not.toBeChecked();
  await content.fill(EDITED_CONTENT);

  await save.click();

  await expect.element(save).toHaveAttribute('aria-busy', 'true');
  await new Promise((resolve) => setTimeout(resolve, REQUEST_SETTLE_MS));
  const flagRequest = { content: INTERVIEW_NOTE.content, important: false };
  expect(bodies).toEqual([flagRequest]);

  allowAnswer();

  await expect.element(getToasts(screen)).toMatchTextContent('Note saved');
  expect(modal.all()).toHaveLength(0);
  expect(bodies).toEqual([
    flagRequest,
    { content: EDITED_CONTENT, important: false },
  ]);
  await expect.element(note).toMatchTextContent('and the notice period');
});

it('says only once that the Note no longer exists when both its flag and an edit made meanwhile find out', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let requestCount = 0;
  const screen = await renderAcmeNotes({
    handlers: [
      http.put(NOTE_PATH, async ({ response }) => {
        requestCount += 1;
        await answerAllowed;
        return response.untyped(answerProblem(INTERVIEW_NOTE_NOT_FOUND));
      }),
    ],
  });
  const note = getInterviewNote(screen);
  await note.getByRole('button', { name: 'Unmark as important' }).click();
  await getEditButton(note).click();
  const { modal, content, save } = getEditModal(screen);
  await content.fill(EDITED_CONTENT);
  await save.click();

  allowAnswer();

  await expect.element(modal).not.toBeInTheDocument();
  await expect
    .element(getToasts(screen).first())
    .toMatchTextContent('That note no longer exists.');
  await new Promise((resolve) => setTimeout(resolve, REQUEST_SETTLE_MS));
  expect(getToasts(screen).all()).toHaveLength(1);
  expect(requestCount).toBe(2);
});

it('opens another Note pressed while the modal is still closing after a save, and says "Note saved" after that', async () => {
  const { handler } = acceptsEdit();
  const { screen, modal, content, save } = await renderEditModal({
    handlers: [handler],
  });
  await content.fill(EDITED_CONTENT);
  const { expectClosingHeld, finishClosing } = await holdClosing(modal);
  await save.click();
  await expectClosingHeld();

  await getEditButton(getNoteItems(screen).nth(0)).click();
  finishClosing();

  await expect.element(content).toHaveValue(RECRUITER_NOTE.content);
  await expectStaysOpen(modal);
  expect(getToasts(screen).all()).toHaveLength(0);
  await modal.getByRole('button', { name: 'Cancel' }).click();
  await expect.element(getToasts(screen)).toMatchTextContent('Note saved');
});

it('does nothing on a click in the empty space beside "Important"', async () => {
  const { modal, important } = await renderEditModal();
  const form = modal.element().querySelector('form');
  if (form === null) {
    throw new Error('The edit modal has no form');
  }
  // Measured while the modal still zooms in, the row would be somewhere else.
  await Promise.all(
    modal
      .element()
      .getAnimations()
      .map(({ finished }) => finished),
  );
  const formBox = form.getBoundingClientRect();
  const checkboxBox = important.element().getBoundingClientRect();

  // The checkbox's row, at the far end from its text.
  await userEvent.click(form, {
    position: {
      x: formBox.width - 2,
      y: checkboxBox.top + checkboxBox.height / 2 - formBox.top,
    },
  });

  await expect.element(important).toBeChecked();
});
