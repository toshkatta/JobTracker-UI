import { useSyncExternalStore } from 'react';

import type { Theme } from '@/shared/theme/resolveTheme.ts';
import {
  chooseTheme,
  getTheme,
  subscribeToTheme,
} from '@/shared/theme/theme.ts';

import { Moon, Sun, type Icon } from './icons.ts';

// What each theme's control switches to.
const OTHER_THEMES = {
  light: { theme: 'dark', icon: Moon },
  dark: { theme: 'light', icon: Sun },
} as const satisfies Record<Theme, { theme: Theme; icon: Icon }>;

export function useThemeSwitch() {
  const currentTheme = useSyncExternalStore(subscribeToTheme, getTheme);
  const { theme, icon } = OTHER_THEMES[currentTheme];

  return {
    otherTheme: theme,
    icon,
    switchTheme: () => {
      chooseTheme(theme);
    },
  };
}
