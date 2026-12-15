import type { ReactNode } from 'react';

import styles from './Summary.module.css';

export type SummaryDetail = { label: string; value: ReactNode };

type SummaryProps = {
  title: string;
  // 1 when the summary heads its page, 2 when it is one of many.
  titleLevel: 1 | 2;
  subtitle: string;
  // Sits in the top-right corner, such as a badge.
  corner: ReactNode;
  // Labelled values under the title, one per row.
  details: SummaryDetail[];
};

// What a summary card and a details panel share, inside their own card.
export function Summary({
  title,
  titleLevel,
  subtitle,
  corner,
  details,
}: SummaryProps) {
  const Title = titleLevel === 1 ? 'h1' : 'h2';

  return (
    <div className={styles.summary}>
      <div className={styles.top}>
        <div className={styles.heading}>
          <Title className={styles.title}>{title}</Title>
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
  );
}
