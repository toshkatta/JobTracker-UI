export type Theme = 'light' | 'dark';

type ResolveThemeInput = {
  // The raw value from storage: null when nothing is stored, and possibly
  // anything at all if someone edited it by hand.
  storedTheme: string | null;
  isDarkPreferred: boolean;
};

// Which theme the app starts in: the stored choice, else the OS setting.
// Its source is also inlined into index.html (see themeScript.ts), so it must
// stay self-contained: no imports and nothing from outside the function body.
export function resolveTheme({
  storedTheme,
  isDarkPreferred,
}: ResolveThemeInput): Theme {
  if (storedTheme === 'light' || storedTheme === 'dark') {
    return storedTheme;
  }
  return isDarkPreferred ? 'dark' : 'light';
}
