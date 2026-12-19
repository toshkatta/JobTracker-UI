import type { ReactNode } from 'react';

import styles from './CardActions.module.css';

type CardActionsProps = {
  children: ReactNode;
};

// A row of actions along the bottom of a card, set off by a rule.
export function CardActions({ children }: CardActionsProps) {
  return <div className={styles.actions}>{children}</div>;
}
