import { Card } from './Card.tsx';
import { Skeleton } from './Skeleton.tsx';

import styles from './SummaryCardSkeleton.module.css';

type SummaryCardSkeletonProps = {
  // How many labelled values the loaded card shows.
  detailCount: number;
};

// A SummaryCard's shape while its content loads.
export function SummaryCardSkeleton({ detailCount }: SummaryCardSkeletonProps) {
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
          {Array.from({ length: detailCount }, (_, index) => (
            <Skeleton key={index} shape="text" />
          ))}
        </div>
      </div>
    </Card>
  );
}
