import { useState, type ComponentProps } from 'react';

import { Button } from './Button.tsx';
import { Eye, EyeOff, Lock } from './icons.ts';
import { TextField } from './TextField.tsx';

type PasswordFieldProps = Omit<
  ComponentProps<typeof TextField>,
  'type' | 'icon' | 'action'
>;

export function PasswordField({ disabled, ...fieldProps }: PasswordFieldProps) {
  const [isShown, setIsShown] = useState(false);

  return (
    <TextField
      {...fieldProps}
      disabled={disabled}
      type={isShown ? 'text' : 'password'}
      icon={Lock}
      action={
        // The name stays the same; aria-pressed says whether it is on.
        <Button
          variant="ghost"
          icon={isShown ? EyeOff : Eye}
          label="Show password"
          aria-pressed={isShown}
          disabled={disabled}
          onClick={() => {
            setIsShown((wasShown) => !wasShown);
          }}
        />
      }
    />
  );
}
