import { resolveTheme } from './resolveTheme.ts';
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
