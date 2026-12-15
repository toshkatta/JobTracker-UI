import type { ReactNode } from 'react';

import styles from './CardGrid.module.css';

type CardGridProps = {
  label: string;
  // Content is loading: assistive technology waits for it.
  isBusy?: boolean;
  // One `<li>` per card.
  children: ReactNode;
};

// A list of cards in 1, 2 or 3 columns, by the design's breakpoints.
export function CardGrid({ label, isBusy = false, children }: CardGridProps) {
  return (
    <ul
      aria-label={label}
      aria-busy={isBusy || undefined}
      className={styles.grid}
    >
      {children}
    </ul>
  );
}
