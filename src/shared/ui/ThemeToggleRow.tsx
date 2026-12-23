import type { Theme } from '@/shared/theme/resolveTheme.ts';

import { MenuRow } from './MenuRow.tsx';
import { useThemeSwitch } from './useThemeSwitch.ts';

const LABELS = { light: 'Light theme', dark: 'Dark theme' } satisfies Record<
  Theme,
  string
>;

// The ThemeToggle as a row of a menu, also named for the theme it switches to.
export function ThemeToggleRow() {
  const { otherTheme, icon, switchTheme } = useThemeSwitch();

  return (
    <MenuRow icon={icon} onClick={switchTheme}>
      {LABELS[otherTheme]}
    </MenuRow>
  );
}
