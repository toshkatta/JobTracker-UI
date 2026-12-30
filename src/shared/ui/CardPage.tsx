import type { ReactNode } from 'react';

import { AppMark } from './AppMark.tsx';
import { joinTokens } from './joinTokens.ts';
import { useIsInsidePageLayout } from './pageLayoutContext.ts';
import { useHeightWithoutErrors } from './useHeightWithoutErrors.ts';

import styles from './CardPage.module.css';

type CardPageProps = {
  title: string;
  description: ReactNode;
  // Controls in the page's top-right corner, such as the theme toggle. Left out
  // inside a layout, whose header has them.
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
  const cardRef = useHeightWithoutErrors();
  const shouldShowCorner = corner !== undefined && !isInsidePageLayout;

  return (
    <div
      className={joinTokens([
        styles.page,
        !isInsidePageLayout && styles.fillsScreen,
      ])}
    >
      {shouldShowCorner && <div className={styles.corner}>{corner}</div>}
      <main ref={cardRef} className={styles.card}>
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
