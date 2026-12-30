import type { ComponentPropsWithRef, ReactNode } from 'react';

import { Field, type FieldMessages } from './Field.tsx';
import type { Icon } from './icons.ts';
import { joinTokens } from './joinTokens.ts';

import fieldStyles from './Field.module.css';
import styles from './TextField.module.css';

type TextFieldProps = Omit<ComponentPropsWithRef<'input'>, 'children'> &
  FieldMessages & {
    icon?: Icon;
    // A control at the end of the input, such as the password field's toggle.
    action?: ReactNode;
    // While an error says the same as the hint.
    isHintHidden?: boolean;
  };

export function TextField({
  label,
  hint,
  isHintHidden,
  error,
  icon: LeadingIcon,
  action,
  id,
  className,
  ...inputProps
}: TextFieldProps) {
  return (
    <Field
      id={id}
      label={label}
      hint={hint}
      isHintHidden={isHintHidden}
      error={error}
    >
      {(control) => (
        <div className={styles.wrapper}>
          {LeadingIcon !== undefined && (
            <LeadingIcon aria-hidden className={styles.icon} />
          )}
          <input
            {...inputProps}
            {...control}
            className={joinTokens([
              fieldStyles.control,
              LeadingIcon !== undefined && styles.hasIcon,
              action !== undefined && styles.hasAction,
              className,
            ])}
          />
          {action !== undefined && (
            <div className={styles.action}>{action}</div>
          )}
        </div>
      )}
    </Field>
  );
}
