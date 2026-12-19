import type { ReactNode } from 'react';

import styles from './ModalActions.module.css';

// A modal's buttons, right-aligned, the one that acts last.
export function ModalActions({ children }: { children: ReactNode }) {
  return <div className={styles.actions}>{children}</div>;
}
