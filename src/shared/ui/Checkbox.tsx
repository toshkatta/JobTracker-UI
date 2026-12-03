import type { ComponentPropsWithRef, ReactNode } from 'react';

import styles from './Checkbox.module.css';
import { joinTokens } from './joinTokens.ts';

type CheckboxProps = Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'children'
> & {
  label: ReactNode;
};

export function Checkbox({ label, className, ...inputProps }: CheckboxProps) {
  return (
    <label className={joinTokens([styles.checkbox, className])}>
      <input {...inputProps} type="checkbox" className={styles.input} />
      {label}
    </label>
  );
}
