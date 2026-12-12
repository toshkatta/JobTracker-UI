import type { ReactNode } from 'react';

import { AppMark } from './AppMark.tsx';
import styles from './CardPage.module.css';
import { joinTokens } from './joinTokens.ts';
import { useIsInsidePageLayout } from './pageLayout.ts';

type CardPageProps = {
  title: string;
  description: ReactNode;
  // Controls in the page's top-right corner, such as the theme toggle.
  corner?: ReactNode;
  // A line under the content, such as a link to the page's counterpart.
  footer?: ReactNode;
  children: ReactNode;
};

export function CardPage({
  title,
  description,
  corner,
  footer,
  children,
}: CardPageProps) {
  // Inside a layout, the card takes the page's place under the header.
  const isInsidePageLayout = useIsInsidePageLayout();

  return (
    <div
      className={joinTokens([
        styles.page,
        !isInsidePageLayout && styles.fillsScreen,
      ])}
    >
      {corner !== undefined && <div className={styles.corner}>{corner}</div>}
      <main className={styles.card}>
        <div className={styles.heading}>
          <AppMark />
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.description}>{description}</p>
        </div>
        {children}
        {footer !== undefined && <p className={styles.footer}>{footer}</p>}
      </main>
    </div>
  );
}
