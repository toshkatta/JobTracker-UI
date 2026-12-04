import type { ReactNode } from 'react';

import { AppMark } from './AppMark.tsx';
import styles from './PageHeader.module.css';

type PageHeaderProps = {
  appName: string;
  // A line of text on the right, such as who is signed in. Cut off with an
  // ellipsis when there is no room.
  note?: ReactNode;
  // Controls on the far right, such as the theme toggle.
  children: ReactNode;
};

// The bar across the top of every page inside the app.
export function PageHeader({ appName, note, children }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <span className={styles.appName}>
          <AppMark size="small" />
          {appName}
        </span>
        <div className={styles.end}>
          {note !== undefined && <p className={styles.note}>{note}</p>}
          {children}
        </div>
      </div>
    </header>
  );
}
