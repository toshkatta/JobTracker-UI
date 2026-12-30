import type { ReactNode } from 'react';

import { CircleAlert } from './icons.ts';

import styles from './ErrorMessage.module.css';

type ErrorMessageProps = {
  children: ReactNode;
};

// Announced as soon as it appears.
export function ErrorMessage({ children }: ErrorMessageProps) {
  return (
    <p role="alert" className={styles.errorMessage} data-error>
      <CircleAlert aria-hidden className={styles.icon} />
      {/* One flex item, so a message with markup inside still wraps as text. */}
      <span>{children}</span>
    </p>
  );
}
