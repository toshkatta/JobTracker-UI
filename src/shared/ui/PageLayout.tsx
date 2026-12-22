import type { ReactNode } from 'react';

import { PageLayoutContext } from './pageLayoutContext.ts';

import styles from './PageLayout.module.css';

type PageLayoutProps = {
  header: ReactNode;
  children: ReactNode;
};

export function PageLayout({ header, children }: PageLayoutProps) {
  return (
    <div className={styles.layout}>
      {header}
      <PageLayoutContext value>{children}</PageLayoutContext>
    </div>
  );
}
