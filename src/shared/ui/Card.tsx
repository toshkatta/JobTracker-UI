import type { ReactNode, Ref } from 'react';

import styles from './Card.module.css';

type CardProps = {
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
};

export function Card({ ref, children }: CardProps) {
  return (
    <div ref={ref} className={styles.card}>
      {children}
    </div>
  );
}
