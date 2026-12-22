import { expect, it } from 'vitest';

import type { Note } from './note.ts';
import { getShownNotes } from './shownNotes.ts';

const FIRST = {
  id: 'first',
  jobApplicationId: 'acme',
  content: 'Call back',
  important: false,
  createdAt: '2026-12-03T09:15:00Z',
  updatedAt: '2026-12-03T09:15:00Z',
} satisfies Note;
const SECOND = { ...FIRST, id: 'second', important: true } satisfies Note;

it('shows the saved Notes as they are when nothing is unanswered', () => {
  expect(
    getShownNotes({
      savedNotes: [FIRST, SECOND],
      idsBeingDeleted: [],
      flagsBeingSaved: [],
    }),
  ).toEqual([FIRST, SECOND]);
});

it('shows a flag being saved on its own Note only', () => {
  expect(
    getShownNotes({
      savedNotes: [FIRST, SECOND],
      idsBeingDeleted: [],
      flagsBeingSaved: [{ noteId: 'second', isImportant: false }],
    }),
  ).toEqual([FIRST, { ...SECOND, important: false }]);
});

it('hides a Note being deleted, also while its flag is being saved', () => {
  expect(
    getShownNotes({
      savedNotes: [FIRST, SECOND],
      idsBeingDeleted: ['first'],
      flagsBeingSaved: [{ noteId: 'first', isImportant: true }],
    }),
  ).toEqual([SECOND]);
});
