import { CardGrid } from '@/shared/ui/CardGrid.tsx';
import {
  SummaryCardSkeleton,
  type SkeletonDetail,
} from '@/shared/ui/SummaryCardSkeleton.tsx';

import { JOB_APPLICATION_LIST_LABEL } from './JobApplicationList.tsx';

// Fills complete rows of the 1-, 2- and 3-column grid, and the first screen.
const SKELETON_CARD_COUNT = 6;

// The same labels as the card's, so each block wraps about where its
// value will.
const CARD_DETAILS = [
  { label: 'Applied On', sampleValue: '20 Nov 2026' },
  { label: 'Salary', sampleValue: '€ 50 000' },
  { label: 'Last Updated', sampleValue: '20 Nov 2026' },
] as const satisfies readonly SkeletonDetail[];

export function JobApplicationListSkeleton() {
  return (
    <CardGrid label={JOB_APPLICATION_LIST_LABEL} state="loading">
      {Array.from({ length: SKELETON_CARD_COUNT }, (_, index) => (
        <li key={index} aria-hidden>
          <SummaryCardSkeleton details={CARD_DETAILS} />
        </li>
      ))}
    </CardGrid>
  );
}
