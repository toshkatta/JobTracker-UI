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
      // A shown password is plain text, which a phone's keyboard would change.
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      action={
        // Named for what pressing it does, so its tooltip is never wrong.
        <Button
          icon={isShown ? EyeOff : Eye}
          label={isShown ? 'Hide password' : 'Show password'}
          disabled={disabled}
          onClick={() => {
            setIsShown((wasShown) => !wasShown);
          }}
        />
      }
    />
  );
}
