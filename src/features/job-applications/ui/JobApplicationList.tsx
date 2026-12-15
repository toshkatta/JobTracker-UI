import { CardGrid } from '@/shared/ui/CardGrid.tsx';

import type { JobApplication } from '../domain/jobApplication.ts';
import { JobApplicationCard } from './JobApplicationCard.tsx';

// Shared with the skeleton, so the list keeps its name while it loads.
export const JOB_APPLICATION_LIST_LABEL = 'Job applications';

type JobApplicationListProps = {
  jobApplications: JobApplication[];
};

export function JobApplicationList({
  jobApplications,
}: JobApplicationListProps) {
  return (
    <CardGrid label={JOB_APPLICATION_LIST_LABEL}>
      {jobApplications.map((jobApplication) => (
        <li key={jobApplication.id}>
          <JobApplicationCard jobApplication={jobApplication} />
        </li>
      ))}
    </CardGrid>
  );
}
