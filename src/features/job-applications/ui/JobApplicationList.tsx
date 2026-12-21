import { memo } from 'react';

import { CardGrid } from '@/shared/ui/CardGrid.tsx';

import type { JobApplication } from '../domain/jobApplication.ts';
import type { ListSearch } from '../domain/listSearch.ts';
import { JobApplicationCard } from './JobApplicationCard.tsx';

// Shared with the skeleton, so the list keeps its name while it loads.
export const JOB_APPLICATION_LIST_LABEL = 'Job applications';

type JobApplicationListProps = {
  jobApplications: JobApplication[];
  // They belong to the previous view, and the next one is loading.
  isReloading: boolean;
  listSearch: ListSearch;
};

// Memoized: a modal opening over the list changes the page's state, not the cards.
export const JobApplicationList = memo(function JobApplicationList({
  jobApplications,
  isReloading,
  listSearch,
}: JobApplicationListProps) {
  return (
    <CardGrid
      label={JOB_APPLICATION_LIST_LABEL}
      state={isReloading ? 'reloading' : 'loaded'}
    >
      {jobApplications.map((jobApplication) => (
        <li key={jobApplication.id}>
          <JobApplicationCard
            jobApplication={jobApplication}
            listSearch={listSearch}
          />
        </li>
      ))}
    </CardGrid>
  );
});
