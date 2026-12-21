import type { ReactNode } from 'react';

import { joinTokens } from './joinTokens.ts';

import styles from './PageTitle.module.css';

type PageTitleProps = {
  title: string;
  // A line under the title, such as how many items the page holds.
  note?: string;
  // The note belongs to the content on screen while the next loads: dimmed.
  isNoteReloading?: boolean;
  // Beside the title, such as a button that adds to the page.
  action?: ReactNode;
};

export function PageTitle({
  title,
  note,
  isNoteReloading = false,
  action,
}: PageTitleProps) {
  return (
    <div className={styles.pageTitle}>
      <div className={styles.text}>
        <h1>{title}</h1>
        {note !== undefined && (
          <p
            className={joinTokens([
              styles.note,
              isNoteReloading && styles.reloading,
            ])}
          >
            {note}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
