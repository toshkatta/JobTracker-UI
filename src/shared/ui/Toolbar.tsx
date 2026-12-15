import type { ReactNode } from 'react';

import styles from './Toolbar.module.css';

type ToolbarProps = {
  // Each a control group: a field and the buttons that act on it.
  children: ReactNode;
};

// A row of controls above the content they shape, wrapping on narrow screens.
export function Toolbar({ children }: ToolbarProps) {
  return <div className={styles.toolbar}>{children}</div>;
}
