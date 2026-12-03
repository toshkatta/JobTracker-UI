import type { Theme } from './resolveTheme.ts';
import { THEME_STORAGE_KEY } from './themeScript.ts';

// The one module that reads and writes the theme in the browser once the
// index.html script has set it: the stored choice and data-theme on <html>.

// The theme on <html>, which the index.html script set before the app started.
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
