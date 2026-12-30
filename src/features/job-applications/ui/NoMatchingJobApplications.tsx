import { Button } from '@/shared/ui/Button.tsx';
import { EmptyState } from '@/shared/ui/EmptyState.tsx';
import { FunnelX } from '@/shared/ui/icons.ts';

type NoMatchingJobApplicationsProps = {
  // Empty when only filters are on.
  searchText: string;
  hasFilters: boolean;
  onClearSearch: () => void;
  // Clears the search too.
  onClearFilters: () => void;
};

// Says what hides them, so an empty list never reads as lost data.
export function NoMatchingJobApplications({
  searchText,
  hasFilters,
  onClearSearch,
  onClearFilters,
}: NoMatchingJobApplicationsProps) {
  return (
    <EmptyState
      icon={FunnelX}
      message={describeNoMatches({ searchText, hasFilters })}
      action={
        hasFilters ? (
          <Button onClick={onClearFilters}>Clear filters</Button>
        ) : (
          <Button onClick={onClearSearch}>Clear search</Button>
        )
      }
    />
  );
}

function describeNoMatches({
  searchText,
  hasFilters,
}: {
  searchText: string;
  hasFilters: boolean;
}) {
  if (searchText === '') {
    return 'None of your job applications match these filters.';
  }
  return hasFilters
    ? `No job applications match “${searchText}” and these filters.`
    : `No job applications match “${searchText}”.`;
}
