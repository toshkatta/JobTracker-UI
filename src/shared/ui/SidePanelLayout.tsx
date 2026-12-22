import type { ReactNode } from 'react';

import styles from './SidePanelLayout.module.css';

type SidePanelLayoutProps = {
  // A compact panel on the left that stays in view, below the page header,
  // while the main column scrolls; on top on narrower screens.
  panel: ReactNode;
  // The main column, which can grow as long as it needs.
  children: ReactNode;
};

export function SidePanelLayout({ panel, children }: SidePanelLayoutProps) {
  return (
    <div className={styles.layout}>
      <div className={styles.panel}>{panel}</div>
      <div className={styles.main}>{children}</div>
    </div>
  );
}
