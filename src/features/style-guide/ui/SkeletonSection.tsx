import { NO_BREAK_SPACE } from '@/shared/text/characters.ts';
import { Badge } from '@/shared/ui/Badge.tsx';
import { Card } from '@/shared/ui/Card.tsx';
import { CardGrid } from '@/shared/ui/CardGrid.tsx';
import { Info } from '@/shared/ui/icons.ts';
import { Skeleton } from '@/shared/ui/Skeleton.tsx';
import { SummaryCard } from '@/shared/ui/SummaryCard.tsx';
import { SummaryCardSkeleton } from '@/shared/ui/SummaryCardSkeleton.tsx';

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
      <h3>A summary card's skeleton beside the card</h3>
      <CardGrid label="Summary card skeleton">
        <li aria-hidden>
          <SummaryCardSkeleton
            details={[
              { label: 'First label', sampleValue: '2 Dec 2026' },
              { label: 'Second label', sampleValue: '55 000' },
              { label: 'Third label', sampleValue: '9 Dec 2026' },
            ]}
          />
        </li>
        <li>
          <SummaryCard
            link={{ to: '/style-guide', hash: 'skeletons' }}
            title="Acme"
            subtitle="Backend Engineer"
            corner={<Badge tone="violet" icon={Info} label="Violet" />}
            details={[
              { label: 'First label', value: '2 Dec 2026' },
              { label: 'Second label', value: `55${NO_BREAK_SPACE}000` },
              { label: 'Third label', value: '9 Dec 2026' },
            ]}
          />
        </li>
      </CardGrid>
    </section>
  );
}
