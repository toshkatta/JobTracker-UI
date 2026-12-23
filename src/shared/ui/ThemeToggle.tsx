import { Button } from './Button.tsx';
import { useThemeSwitch } from './useThemeSwitch.ts';

// Shows, and is named for, the theme it switches to.
export function ThemeToggle() {
  const { otherTheme, icon, switchTheme } = useThemeSwitch();

  return (
    <Button
      icon={icon}
      iconSize="medium"
      label={`Switch to ${otherTheme} theme`}
      onClick={switchTheme}
    />
  );
}
