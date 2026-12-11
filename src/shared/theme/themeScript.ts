import { resolveTheme } from './resolveTheme.ts';

export const THEME_STORAGE_KEY = 'jobtracker.theme';
export const PREFERS_DARK_QUERY = '(prefers-color-scheme: dark)';

// Runs inline in index.html before the first paint, so a reload never flashes
// the other theme. It embeds resolveTheme's source, the unit-tested decision.
// Reading storage throws when the browser blocks it; the OS setting decides.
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
