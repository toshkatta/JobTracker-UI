import { expect, it } from 'vitest';

import {
  PREFERS_DARK_QUERY,
  THEME_STORAGE_KEY,
  themeScript,
} from './themeScript.ts';

type PageState = {
  storedTheme: string | null;
  prefersDark: boolean;
  canReadStorage?: boolean;
};

// Runs the inline script against a stand-in for the page and returns the
// data-theme it set on <html>.
function runThemeScript({
  storedTheme,
  prefersDark,
  canReadStorage = true,
}: PageState) {
  const dataset: Record<string, string> = {};
  const documentElement = { dataset };
  const localStorage = {
    getItem: (key: string) => {
      if (!canReadStorage) {
        throw new Error('Storage is blocked');
      }
      return key === THEME_STORAGE_KEY ? storedTheme : null;
    },
  };
  const matchMedia = (query: string) => ({
    matches: query === PREFERS_DARK_QUERY && prefersDark,
  });

  new Function('document', 'localStorage', 'matchMedia', themeScript)(
    { documentElement },
    localStorage,
    matchMedia,
  );
  return documentElement.dataset.theme;
}

it('sets the stored theme on the document, whatever the OS setting', () => {
  expect(runThemeScript({ storedTheme: 'light', prefersDark: true })).toBe(
    'light',
  );
  expect(runThemeScript({ storedTheme: 'dark', prefersDark: false })).toBe(
    'dark',
  );
});

it('sets the OS theme on the document when nothing is stored', () => {
  expect(runThemeScript({ storedTheme: null, prefersDark: true })).toBe('dark');
  expect(runThemeScript({ storedTheme: null, prefersDark: false })).toBe(
    'light',
  );
});

it('follows the OS setting when storage cannot be read', () => {
  expect(
    runThemeScript({
      storedTheme: 'light',
      prefersDark: true,
      canReadStorage: false,
    }),
  ).toBe('dark');
});
