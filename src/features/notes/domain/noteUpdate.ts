import { parseInstant } from '@/shared/time/instants.ts';

import type { Note } from './note.ts';

// The flag counts as much as the text: the API moves `updatedAt` for both.
export function isNoteUpdated({
  createdAt,
  updatedAt,
}: Pick<Note, 'createdAt' | 'updatedAt'>) {
  return parseInstant(updatedAt) > parseInstant(createdAt);
}
