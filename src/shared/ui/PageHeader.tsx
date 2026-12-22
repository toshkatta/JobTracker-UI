import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { AppMark } from './AppMark.tsx';

import styles from './PageHeader.module.css';

type PageHeaderProps = {
  appName: string;
  // A line on the right, such as who is signed in. It shrinks first, so text
  // that can be long goes in an EllipsisText.
  note?: ReactNode;
  // Controls on the far right, such as the theme toggle.
  children: ReactNode;
};

// Must be a PageLayout's header, or it covers its own controls' tooltips.
export function PageHeader({ appName, note, children }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to="/" className={styles.appName}>
          <AppMark size="small" />
          {appName}
        </Link>
        <div className={styles.end}>
          {note !== undefined && <p className={styles.note}>{note}</p>}
          {children}
        </div>
      </div>
    </header>
  );
}
