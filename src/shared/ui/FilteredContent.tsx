import { useId, type ReactNode } from 'react';

import { toViewTransitionName } from './viewTransition.ts';

import styles from './FilteredContent.module.css';

type FilteredContentProps = {
  children: ReactNode;
};

// The content under an applied-filters line. It has a view-transition-name,
// so it slides as the line opens, closes or wraps in a filter change.
export function FilteredContent({ children }: FilteredContentProps) {
  const id = useId();

  return (
    <div
      className={styles.content}
      style={{ viewTransitionName: toViewTransitionName([id]) }}
    >
      {children}
    </div>
  );
}
