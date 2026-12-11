export type Theme = 'light' | 'dark';

type ResolveThemeInput = {
  // Null when nothing is stored; anything at all if someone edited it by hand.
  storedTheme: string | null;
  isDarkPreferred: boolean;
};

// Inlined into index.html (see themeScript.ts), so it must stay self-contained:
// no imports, nothing from outside the function body.
export function resolveTheme({
  storedTheme,
  isDarkPreferred,
}: ResolveThemeInput): Theme {
  if (storedTheme === 'light' || storedTheme === 'dark') {
    return storedTheme;
  }
  return isDarkPreferred ? 'dark' : 'light';
}
