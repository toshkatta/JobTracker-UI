import type { ReactNode } from 'react';

import { joinTokens } from './joinTokens.ts';
import { useIsWrapping } from './useIsWrapping.ts';

import styles from './ButtonRow.module.css';

type ButtonRowProps = {
  isEndAligned?: boolean;
  children: ReactNode;
};

// Buttons side by side, or one per row at full width when they don't all fit.
export function ButtonRow({ isEndAligned = false, children }: ButtonRowProps) {
  const { ref, isWrapping } = useIsWrapping();
  return (
    <div
      ref={ref}
      data-button-row
      data-stacked={isWrapping ? '' : undefined}
      className={joinTokens([styles.row, isEndAligned && styles.endAligned])}
    >
      {children}
    </div>
  );
}
