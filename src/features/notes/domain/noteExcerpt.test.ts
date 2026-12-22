import { expect, it } from 'vitest';

import { getNoteExcerpt } from './noteExcerpt.ts';

const EIGHTY_CHARACTERS = `${'a'.repeat(39)} ${'b'.repeat(40)}`;

it('keeps a Note of up to 80 characters whole', () => {
  expect(getNoteExcerpt('Call back')).toBe('Call back');
  expect(getNoteExcerpt(EIGHTY_CHARACTERS)).toBe(EIGHTY_CHARACTERS);
});

it('cuts a longer Note after the last whole word that fits, with an ellipsis', () => {
  expect(getNoteExcerpt(`${EIGHTY_CHARACTERS}b`)).toBe(`${'a'.repeat(39)}…`);
  expect(getNoteExcerpt(`${EIGHTY_CHARACTERS} more`)).toBe(
    `${EIGHTY_CHARACTERS}…`,
  );
});

it('puts a Note of several lines on one', () => {
  expect(getNoteExcerpt('  Bring:\n\n  - passport\t- CV \n')).toBe(
    'Bring: - passport - CV',
  );
});

it('cuts a first word too long to fit, never through an emoji', () => {
  expect(getNoteExcerpt('🚀'.repeat(81))).toBe(`${'🚀'.repeat(80)}…`);
});
