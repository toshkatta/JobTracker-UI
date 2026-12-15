import { CardGrid } from '@/shared/ui/CardGrid.tsx';
import { SummaryCardSkeleton } from '@/shared/ui/SummaryCardSkeleton.tsx';

import { JOB_APPLICATION_LIST_LABEL } from './JobApplicationList.tsx';

// Fills complete rows of the 1-, 2- and 3-column grid, and the first screen.
const SKELETON_CARD_COUNT = 6;

// Applied On, salary and last updated.
const CARD_DETAIL_COUNT = 3;

export function JobApplicationListSkeleton() {
  return (
    <CardGrid label={JOB_APPLICATION_LIST_LABEL} state="loading">
      {Array.from({ length: SKELETON_CARD_COUNT }, (_, index) => (
        <li key={index} aria-hidden>
          <SummaryCardSkeleton detailCount={CARD_DETAIL_COUNT} />
        </li>
      ))}
    </CardGrid>
  );
}
