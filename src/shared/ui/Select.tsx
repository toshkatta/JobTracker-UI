import type { ComponentPropsWithRef } from 'react';

import fieldStyles from './Field.module.css';
import { Field, type FieldMessages } from './Field.tsx';
import { ChevronDown } from './icons.ts';
import { joinTokens } from './joinTokens.ts';
import styles from './Select.module.css';

// The options are the native <option> children.
type SelectProps = ComponentPropsWithRef<'select'> & FieldMessages;

export function Select({
  label,
  hint,
  error,
  id,
  className,
  ...selectProps
}: SelectProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      {(control) => (
        <div className={styles.wrapper}>
          <select
            {...selectProps}
            {...control}
            className={joinTokens([
              fieldStyles.control,
              styles.select,
              className,
            ])}
          />
          <ChevronDown aria-hidden className={styles.chevron} />
        </div>
      )}
    </Field>
  );
}
