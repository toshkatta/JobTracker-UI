import type { ReactNode } from 'react';

import styles from './CardStack.module.css';

type CardStackProps = {
  label: string;
  // One `<li>` per card.
  children: ReactNode;
};

export function CardStack({ label, children }: CardStackProps) {
  return (
    <ul aria-label={label} className={styles.stack}>
      {children}
    </ul>
  );
}
