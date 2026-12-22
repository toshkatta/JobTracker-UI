import { z } from 'zod';

import type { components } from '@/shared/api/schema.d.ts';
import { countCharacters } from '@/shared/text/countCharacters.ts';

import type { Note } from './note.ts';

// The API's own limit.
export const NOTE_MAX_LENGTH = 2000;

// The fields the API can name in its field errors.
export const NOTE_FIELDS = [
  'content',
] as const satisfies readonly (keyof NoteFormValues)[];

// The parts of a Note the User writes.
export type NoteFormValues = Pick<Note, 'content' | 'important'>;

export type NoteRequest = components['schemas']['NoteRequest'];

export const EMPTY_NOTE_FORM: NoteFormValues = {
  content: '',
  important: false,
};

// The content isn't trimmed: a Note is kept exactly as the User typed it.
export const noteFormSchema = z.object({
  content: z
    .string()
    .refine((content) => content.trim() !== '', {
      error: 'Write something first.',
    })
    .refine((content) => countCharacters(content) <= NOTE_MAX_LENGTH, {
      error: `Use at most ${NOTE_MAX_LENGTH} characters.`,
    }),
  important: z.boolean(),
}) satisfies z.ZodType<NoteRequest, NoteFormValues>;
