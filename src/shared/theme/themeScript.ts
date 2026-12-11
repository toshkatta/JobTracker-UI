import { resolveTheme } from './resolveTheme.ts';

export const THEME_STORAGE_KEY = 'jobtracker.theme';
export const PREFERS_DARK_QUERY = '(prefers-color-scheme: dark)';

// Inline in index.html, so a reload never flashes the other theme; it embeds
// resolveTheme. Blocked storage throws, and then the OS setting decides.
export const themeScript = `(function () {
  var storedTheme = null;
  try {
    storedTheme = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
  } catch (error) {}
  document.documentElement.dataset.theme = (${resolveTheme.toString()})({
    storedTheme: storedTheme,
    isDarkPreferred: matchMedia(${JSON.stringify(PREFERS_DARK_QUERY)}).matches,
  });
})();`;
