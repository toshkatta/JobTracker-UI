import type { ReactNode } from 'react';

import styles from './VisuallyHidden.module.css';

// Text for screen readers alone, where the look already says it.
export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className={styles.visuallyHidden}>{children}</span>;
}
