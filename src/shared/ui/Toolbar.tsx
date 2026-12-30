import type { ReactNode } from 'react';

import styles from './Toolbar.module.css';

type ToolbarProps = {
  // Control groups, and a `ToolbarRow` around a control group and a button that
  // share a row on a phone.
  children: ReactNode;
};

// Controls above the content they shape: in a line that wraps when it is too
// long, and on a phone in rows at the full width.
export function Toolbar({ children }: ToolbarProps) {
  return <div className={styles.toolbar}>{children}</div>;
}
