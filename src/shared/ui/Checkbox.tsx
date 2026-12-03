import type { ComponentPropsWithRef, ReactNode } from 'react';

import styles from './Checkbox.module.css';

type CheckboxProps = Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'children'
> & {
  label: ReactNode;
};

export function Checkbox({ label, className, ...inputProps }: CheckboxProps) {
  return (
    <label className={[styles.checkbox, className].filter(Boolean).join(' ')}>
      <input {...inputProps} type="checkbox" className={styles.input} />
      {label}
    </label>
  );
}
