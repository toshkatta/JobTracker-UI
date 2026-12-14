import type { ComponentPropsWithRef, ReactNode } from 'react';

import { joinTokens } from './joinTokens.ts';

import styles from './Checkbox.module.css';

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
