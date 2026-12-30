import { Card } from './Card.tsx';
import { Skeleton } from './Skeleton.tsx';

import styles from './SummaryCardSkeleton.module.css';

export type SkeletonDetail = {
  label: string;
  // About as wide as the values that will load.
  sampleValue: string;
};

type SummaryCardSkeletonProps = {
  // Stand-ins for the card's labelled values. Their text isn't seen: it makes
  // each block wrap about where a loaded value would, with larger text.
  details: readonly SkeletonDetail[];
};

// A SummaryCard's shape while its content loads.
export function SummaryCardSkeleton({ details }: SummaryCardSkeletonProps) {
  return (
    <Card>
      <div className={styles.summary}>
        <div className={styles.heading}>
          <div className={styles.top}>
            <div className={styles.title}>
              <Skeleton shape="heading" />
            </div>
            <Skeleton shape="badge" />
          </div>
          <div className={styles.subtitle}>
            <Skeleton shape="text" />
          </div>
        </div>
        <div className={styles.details}>
          {details.map(({ label, sampleValue }) => (
            <div key={label} className={styles.detail}>
              <div className={styles.sample}>
                <span data-text={label} />
                <span className={styles.sampleValue} data-text={sampleValue} />
              </div>
              <Skeleton shape="fill" />
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
