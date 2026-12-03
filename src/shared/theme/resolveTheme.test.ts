import { expect, it } from 'vitest';

import { resolveTheme } from './resolveTheme.ts';

it('uses the stored choice over the OS setting', () => {
  expect(resolveTheme({ storedTheme: 'light', prefersDark: true })).toBe(
    'light',
  );
  expect(resolveTheme({ storedTheme: 'dark', prefersDark: false })).toBe(
    'dark',
  );
});

it('follows the OS setting when nothing is stored', () => {
  expect(resolveTheme({ storedTheme: null, prefersDark: true })).toBe('dark');
  expect(resolveTheme({ storedTheme: null, prefersDark: false })).toBe('light');
});

it('follows the OS setting when the stored value is not a theme', () => {
  expect(resolveTheme({ storedTheme: 'sepia', prefersDark: true })).toBe(
    'dark',
  );
});
