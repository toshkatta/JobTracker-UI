import type { ReactNode } from 'react';

import styles from './ModalActions.module.css';

type ModalActionsProps = {
  // Sits apart at the start: a button that neither closes nor submits.
  startAction?: ReactNode;
  children: ReactNode;
};

// A modal's buttons: the ones that close it right-aligned, the one that acts
// last.
export function ModalActions({ startAction, children }: ModalActionsProps) {
  return (
    <div className={styles.actions}>
      {startAction !== undefined && (
        <div className={styles.start}>{startAction}</div>
      )}
      {children}
    </div>
  );
}
