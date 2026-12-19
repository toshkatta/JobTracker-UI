import { Button } from '@/shared/ui/Button.tsx';
import { EmptyState } from '@/shared/ui/EmptyState.tsx';
import { FunnelX } from '@/shared/ui/icons.ts';

type NoMatchingJobApplicationsProps = {
  onClearFilters: () => void;
};

// Says the filters hide them, so an empty list never reads as lost data.
export function NoMatchingJobApplications({
  onClearFilters,
}: NoMatchingJobApplicationsProps) {
  return (
    <EmptyState
      icon={FunnelX}
      message="None of your job applications match these filters."
      action={<Button onClick={onClearFilters}>Clear filters</Button>}
    />
  );
}
