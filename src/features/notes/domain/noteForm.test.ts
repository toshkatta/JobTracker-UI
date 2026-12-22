import { expect, it } from 'vitest';

import { noteFormSchema } from './noteForm.ts';

const EMOJI = '🚀';

function getContentErrors(content: string) {
  const result = noteFormSchema.safeParse({ content, important: false });
  return result.success
    ? []
    : result.error.issues.map(({ message }) => message);
}

it('keeps the content as typed, line breaks and surrounding spaces included', () => {
  const values = { content: '  Bring:\n\n - passport \n', important: true };

  expect(noteFormSchema.parse(values)).toEqual(values);
});

it.for([
  { name: 'empty', content: '' },
  { name: 'only spaces', content: '   ' },
  { name: 'only line breaks and tabs', content: '\n\t\n' },
])('refuses content that is $name', ({ content }) => {
  expect(getContentErrors(content)).toEqual(['Write something first.']);
});

it.for([
  { name: 'characters', character: 'a' },
  { name: 'emoji, each counted once as the API does', character: EMOJI },
])('accepts 2000 $name and refuses 2001', ({ character }) => {
  expect(getContentErrors(character.repeat(2000))).toEqual([]);
  expect(getContentErrors(character.repeat(2001))).toEqual([
    'Use at most 2000 characters.',
  ]);
});
