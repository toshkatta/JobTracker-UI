import type { ReactNode } from 'react';

import type { Icon } from './icons.ts';

import styles from './EmptyState.module.css';

type EmptyStateProps = {
  icon: Icon;
  message: string;
  // What to do next, such as a button that creates the first item; left out
  // when the place to do it is right beside the empty state.
  action?: ReactNode;
};

export function EmptyState({
  icon: StateIcon,
  message,
  action,
}: EmptyStateProps) {
  return (
    <div className={styles.emptyState}>
      <StateIcon aria-hidden className={styles.icon} />
      <p>{message}</p>
      {action}
    </div>
  );
}
