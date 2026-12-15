import type { ReactNode } from 'react';

import { Card } from './Card.tsx';

import styles from './SummaryCard.module.css';

type SummaryCardDetail = { label: string; value: ReactNode };

type SummaryCardProps = {
  title: string;
  subtitle: string;
  // Sits in the top-right corner, such as a badge.
  corner: ReactNode;
  // Labelled values under the title, one per row.
  details: SummaryCardDetail[];
};

export function SummaryCard({
  title,
  subtitle,
  corner,
  details,
}: SummaryCardProps) {
  return (
    <Card>
      <div className={styles.summary}>
        <div className={styles.top}>
          <div className={styles.heading}>
            <h2 className={styles.title}>{title}</h2>
            <p className={styles.subtitle}>{subtitle}</p>
          </div>
          <div className={styles.corner}>{corner}</div>
        </div>
        <dl className={styles.details}>
          {details.map(({ label, value }) => (
            <div key={label} className={styles.detail}>
              <dt className={styles.label}>{label}</dt>
              <dd className={styles.value}>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Card>
  );
}
