import type { Theme } from './resolveTheme.ts';
import { THEME_STORAGE_KEY } from './themeScript.ts';

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributeFilter: ['data-theme'],
  });
  return () => {
    observer.disconnect();
  };
}

// Stored, so it wins over the OS setting from now on. If storage is blocked, it
// lasts until the page reloads.
export function chooseTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage is blocked by the browser: the theme still switches.
  }
}
