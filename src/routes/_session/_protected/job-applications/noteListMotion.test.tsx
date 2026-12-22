import { expect, it, onTestFinished } from 'vitest';
import { commands } from 'vitest/browser';

import { recordAnimations } from '@/test/animations.ts';
import { http } from '@/test/http.ts';
import {
  getNoteItems,
  INTERVIEW_NOTE,
  NOTE_PATH,
  NOTES_PATH,
  RECRUITER_NOTE,
} from '@/test/notes.ts';
import { renderAcmeNotes } from '@/test/renderAcmeNotes.ts';
import type { renderRoute } from '@/test/renderRoute.tsx';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

const EMPTY_MESSAGE =
  'No notes yet. Write down what happened or what to ask next.';

const answersNoteChanges = [
  http.post(NOTES_PATH, ({ response }) => response(201).json(INTERVIEW_NOTE)),
  http.delete(NOTE_PATH, ({ response }) => response(204).empty()),
];

function getNotesSection(screen: Screen) {
  return screen.getByRole('region', { name: /^Notes \(/ });
}

async function addInterviewNote(screen: Screen) {
  await screen
    .getByRole('textbox', { name: 'New note' })
    .fill(INTERVIEW_NOTE.content);
  await screen.getByRole('button', { name: 'Add note' }).click();
}

async function deleteRecruiterNote(screen: Screen) {
  await getNoteItems(screen)
    .filter({ hasText: RECRUITER_NOTE.content })
    .getByRole('button', { name: 'Delete note' })
    .click();
  await screen
    .getByRole('dialog', { name: 'Delete this note?' })
    .getByRole('button', { name: 'Delete' })
    .click();
}

it('unfolds a new Note into the list, and moves no other', async () => {
  const screen = await renderAcmeNotes({
    notes: [RECRUITER_NOTE],
    handlers: answersNoteChanges,
  });
  const animations = recordAnimations(getNotesSection(screen));

  await addInterviewNote(screen);

  await expect
    .poll(() => animations)
    .toEqual([
      {
        text: expect.stringContaining(INTERVIEW_NOTE.content),
        properties: ['gridTemplateRows', 'opacity'],
      },
    ]);
});

it('folds a deleted Note away, then takes it off the page', async () => {
  const screen = await renderAcmeNotes({ handlers: answersNoteChanges });
  const section = getNotesSection(screen);
  const animations = recordAnimations(section);

  await deleteRecruiterNote(screen);

  await expect
    .poll(() => animations)
    .toEqual([
      {
        text: expect.stringContaining(RECRUITER_NOTE.content),
        properties: ['gridTemplateRows', 'opacity'],
      },
    ]);
  await expect
    .element(section.getByText(RECRUITER_NOTE.content, { exact: true }))
    .not.toBeInTheDocument();
});

it('swaps the last Note for the empty message, and back when one is added', async () => {
  const screen = await renderAcmeNotes({
    notes: [RECRUITER_NOTE],
    handlers: answersNoteChanges,
  });
  const section = getNotesSection(screen);
  const message = section.getByText(EMPTY_MESSAGE, { exact: true });
  const animations = recordAnimations(section);

  await deleteRecruiterNote(screen);

  await expect.element(message).toBeVisible();
  await expect.element(section.getByRole('list')).not.toBeInTheDocument();
  expect(animations).toHaveLength(2);

  await addInterviewNote(screen);

  await expect.element(message).not.toBeInTheDocument();
  await expect
    .element(getNoteItems(screen))
    .toMatchTextContent(INTERVIEW_NOTE.content);
  expect(animations).toHaveLength(4);
});

it('only fades Notes in and out with reduced motion', async () => {
  await commands.emulateReducedMotion('reduce');
  onTestFinished(() => commands.emulateReducedMotion(null));
  const screen = await renderAcmeNotes({
    notes: [RECRUITER_NOTE],
    handlers: answersNoteChanges,
  });
  const animations = recordAnimations(getNotesSection(screen));

  await addInterviewNote(screen);
  await expect.poll(() => animations).toHaveLength(1);
  await deleteRecruiterNote(screen);

  await expect
    .poll(() => animations.map(({ properties }) => properties))
    .toEqual([['opacity'], ['opacity']]);
});
