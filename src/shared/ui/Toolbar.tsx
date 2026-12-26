import type { ReactNode } from 'react';

import styles from './Toolbar.module.css';

type ToolbarProps = {
  // Control groups, each a field and the buttons that act on it, then a
  // button that opens more of them, such as "More filters".
  children: ReactNode;
};

// A row of controls above the content they shape, wrapping on narrow screens.
export function Toolbar({ children }: ToolbarProps) {
  return <div className={styles.toolbar}>{children}</div>;
}
