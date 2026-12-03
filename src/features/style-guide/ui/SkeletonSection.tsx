import { Card } from '@/shared/ui/Card.tsx';
import { Skeleton } from '@/shared/ui/Skeleton.tsx';

import styles from './CardSection.module.css';
import pageStyles from './StyleGuidePage.module.css';

export function SkeletonSection() {
  return (
    <section className={pageStyles.section} aria-labelledby="skeletons">
      <h2 id="skeletons">Skeletons</h2>
      <div className={styles.cards}>
        <Card>
          <div className={pageStyles.stack}>
            <Skeleton shape="heading" />
            <Skeleton shape="text" />
            <Skeleton shape="badge" />
          </div>
        </Card>
        <Skeleton shape="block" />
      </div>
    </section>
  );
}
