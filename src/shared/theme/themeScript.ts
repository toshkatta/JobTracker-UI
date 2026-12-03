import { resolveTheme } from './resolveTheme.ts';

export const THEME_STORAGE_KEY = 'jobtracker.theme';
export const PREFERS_DARK_QUERY = '(prefers-color-scheme: dark)';

// The classic inline script index.html runs before the first paint, so a
// reload never flashes the other theme. It is the only place the starting
// theme is decided, and it embeds resolveTheme's own source, so that decision
// is the unit-tested function. Reading
// storage can throw (storage blocked by the browser); the OS setting decides
// then.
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
