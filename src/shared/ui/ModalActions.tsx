import type { ReactNode } from 'react';

import { ButtonRow } from './ButtonRow.tsx';

import styles from './ModalActions.module.css';

type ModalActionsProps = {
  // On one line, sits apart at the start: a button that neither closes nor submits.
  startAction?: ReactNode;
  children: ReactNode;
};

// A modal's buttons, ending with the one that acts. On one line they are
// right-aligned, except `startAction`.
export function ModalActions({ startAction, children }: ModalActionsProps) {
  return (
    <ButtonRow isEndAligned>
      {startAction !== undefined && (
        <div className={styles.start}>{startAction}</div>
      )}
      {children}
    </ButtonRow>
  );
}
