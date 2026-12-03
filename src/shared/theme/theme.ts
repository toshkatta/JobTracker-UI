import { resolveTheme, type Theme } from './resolveTheme.ts';
import { PREFERS_DARK_QUERY, THEME_STORAGE_KEY } from './themeScript.ts';

// The one module that reads and writes the theme in the browser: storage, the
// OS setting and data-theme on <html>.

function readStoredTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

// Sets the starting theme on <html>, decided the same way as by the index.html
// script, which has normally done it already before the first paint.
export function applyStartingTheme() {
  document.documentElement.dataset.theme = resolveTheme({
    storedTheme: readStoredTheme(),
    prefersDark: matchMedia(PREFERS_DARK_QUERY).matches,
  });
}

// The theme on <html>. Light until the starting theme is applied.
export function readTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

// Calls onChange whenever the theme on <html> changes, whoever set it.
// Returns the unsubscribe function.
export function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributeFilter: ['data-theme'],
  });
  return () => {
    observer.disconnect();
  };
}

// The User's choice: applied at once, and stored so it wins over the OS
// setting from now on. If storage is blocked, it lasts until the page reloads.
export function chooseTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage is blocked by the browser: the theme still switches.
  }
}
