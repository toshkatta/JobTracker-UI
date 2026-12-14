import type { ReactNode } from 'react';

import { CircleAlert } from './icons.ts';

import styles from './FormError.module.css';

type FormErrorProps = {
  children: ReactNode;
};

// Announced as soon as it appears.
export function FormError({ children }: FormErrorProps) {
  return (
    <p role="alert" className={styles.formError}>
      <CircleAlert aria-hidden className={styles.icon} />
      {/* One flex item, so a message with markup inside still wraps as text. */}
      <span>{children}</span>
    </p>
  );
}
