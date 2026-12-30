import type { ReactNode } from 'react';

import styles from './ToolbarRow.module.css';

type ToolbarRowProps = {
  // A control group, then a button.
  children: ReactNode;
};

// Controls that share one row of a toolbar on a phone. On wider screens they
// flow in one line with the toolbar's other controls.
export function ToolbarRow({ children }: ToolbarRowProps) {
  return <div className={styles.row}>{children}</div>;
}
