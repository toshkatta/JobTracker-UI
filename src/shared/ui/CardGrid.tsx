import type { ReactNode } from 'react';

import { joinTokens } from './joinTokens.ts';

import styles from './CardGrid.module.css';

// Loading: the cards are placeholders. Reloading: the cards are the previous
// data, dimmed until the next arrives.
type CardGridState = 'loaded' | 'loading' | 'reloading';

type CardGridProps = {
  label: string;
  state?: CardGridState;
  // One `<li>` per card.
  children: ReactNode;
};

// A list of cards in 1, 2 or 3 columns, by the design's breakpoints.
export function CardGrid({ label, state = 'loaded', children }: CardGridProps) {
  return (
    <ul
      aria-label={label}
      // Assistive technology waits for the content that is on its way.
      aria-busy={state !== 'loaded' || undefined}
      className={joinTokens([
        styles.grid,
        state === 'reloading' && styles.reloading,
      ])}
    >
      {children}
    </ul>
  );
}
