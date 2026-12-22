import type { ReactNode } from 'react';

import styles from './FormFooter.module.css';

type FormFooterProps = {
  // A small option, such as a checkbox, then the submit button.
  children: ReactNode;
};

// The last row of a short form on a page: its option at the start and its
// submit at the end, wrapping on narrow screens.
export function FormFooter({ children }: FormFooterProps) {
  return <div className={styles.footer}>{children}</div>;
}
