import type { ReactNode } from 'react';

import { joinTokens } from './joinTokens.ts';
import { Skeleton } from './Skeleton.tsx';

import styles from './PageTitle.module.css';

// Reloading: the text belongs to the content on screen while the next loads,
// dimmed. Loading: a skeleton. Unknown: empty, with the line's height kept.
export type PageTitleNote =
  | { state: 'loaded' | 'reloading'; text: string }
  | { state: 'loading' | 'unknown' };

type PageTitleProps = {
  title: string;
  // A line under the title, such as how many items the page holds.
  note?: PageTitleNote;
  // Beside the title, such as a button that adds to the page.
  action?: ReactNode;
};

export function PageTitle({ title, note, action }: PageTitleProps) {
  return (
    <div className={styles.pageTitle}>
      <div className={styles.text}>
        <h1>{title}</h1>
        {note !== undefined && (
          <p
            className={joinTokens([
              styles.note,
              note.state === 'reloading' && styles.reloading,
            ])}
          >
            {note.state === 'loading' && <Skeleton shape="text" />}
            {'text' in note && note.text}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
