import { useSyncExternalStore } from 'react';

import {
  chooseTheme,
  readTheme,
  subscribeToTheme,
} from '@/shared/theme/theme.ts';

import { Button } from './Button.tsx';
import { Moon, Sun } from './icons.ts';

// Switches between the light and the dark theme. It shows and is named for
// the theme it switches to.
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeToTheme, readTheme);

  return theme === 'light' ? (
    <Button
      variant="ghost"
      icon={Moon}
      iconSize="medium"
      label="Switch to dark theme"
      onClick={() => {
        chooseTheme('dark');
      }}
    />
  ) : (
    <Button
      variant="ghost"
      icon={Sun}
      iconSize="medium"
      label="Switch to light theme"
      onClick={() => {
        chooseTheme('light');
      }}
    />
  );
}
