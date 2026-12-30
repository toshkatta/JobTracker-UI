import { expect, it } from 'vitest';

import { splitLastCharacter } from './splitLastCharacter.ts';

it.for([
  { text: 'Acme', start: 'Acm', last: 'e' },
  { text: 'A', start: '', last: 'A' },
  { text: 'Rocket 🚀', start: 'Rocket ', last: '🚀' },
  { text: 'Bulgaria 🇧🇬', start: 'Bulgaria ', last: '🇧🇬' },
  { text: 'Cafe\u0301', start: 'Caf', last: 'e\u0301' },
  { text: '', start: '', last: '' },
])('splits "$text" before its last character', ({ text, start, last }) => {
  expect(splitLastCharacter(text)).toEqual({ start, last });
});
