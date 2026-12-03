import { expect, it } from 'vitest';

import { resolveTheme } from './resolveTheme.ts';

it('uses the stored choice over the OS setting', () => {
  expect(resolveTheme({ storedTheme: 'light', isDarkPreferred: true })).toBe(
    'light',
  );
  expect(resolveTheme({ storedTheme: 'dark', isDarkPreferred: false })).toBe(
    'dark',
  );
});

it('follows the OS setting when nothing is stored', () => {
  expect(resolveTheme({ storedTheme: null, isDarkPreferred: true })).toBe(
    'dark',
  );
  expect(resolveTheme({ storedTheme: null, isDarkPreferred: false })).toBe(
    'light',
  );
});

it('follows the OS setting when the stored value is not a theme', () => {
  expect(resolveTheme({ storedTheme: 'sepia', isDarkPreferred: true })).toBe(
    'dark',
  );
});
