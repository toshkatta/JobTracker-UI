import { expect, it } from 'vitest';

import { getCarriedEmail } from './carriedEmail.ts';

it('gives the email a history entry holds', () => {
  expect(getCarriedEmail({ carriedEmail: 'user@example.com' })).toBe(
    'user@example.com',
  );
});

it.each([
  ['a number', { carriedEmail: 42 }],
  ['an object', { carriedEmail: { email: 'user@example.com' } }],
  ['a list', { carriedEmail: ['user@example.com'] }],
  ['null', { carriedEmail: null }],
  ['nothing', {}],
])('ignores %s in place of the email', (_case, historyState) => {
  expect(getCarriedEmail(historyState)).toBeUndefined();
});
