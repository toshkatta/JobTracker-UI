import { Button } from '@/shared/ui/Button.tsx';
import { EmptyState } from '@/shared/ui/EmptyState.tsx';
import { FunnelX } from '@/shared/ui/icons.ts';

import { toStatusName, type StatusSlug } from '../domain/listSearch.ts';

type NoMatchingJobApplicationsProps = {
  status: StatusSlug;
  onClearFilter: () => void;
};

// Says the filter hides them, so an empty list never reads as lost data.
export function NoMatchingJobApplications({
  status,
  onClearFilter,
}: NoMatchingJobApplicationsProps) {
  return (
    <EmptyState
      icon={FunnelX}
      message={`None of your job applications are at ${toStatusName(status)}.`}
      action={<Button onClick={onClearFilter}>Clear filters</Button>}
    />
  );
}
