import type { ReactNode } from 'react';

import styles from './FormError.module.css';
import { CircleAlert } from './icons.ts';

type FormErrorProps = {
  children: ReactNode;
};

// An error about the whole form rather than one field, announced as soon as it
// appears.
export function FormError({ children }: FormErrorProps) {
  return (
    <p role="alert" className={styles.formError}>
      <CircleAlert aria-hidden className={styles.icon} />
      {children}
    </p>
  );
}
