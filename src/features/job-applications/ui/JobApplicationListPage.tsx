import { useQuery } from '@tanstack/react-query';

import { getLoadFailureReason } from '@/shared/api/requestFailure.ts';
import { useShownLoadError } from '@/shared/api/useShownLoadError.ts';
import { PageContent } from '@/shared/ui/PageContent.tsx';
import { PageTitle } from '@/shared/ui/PageTitle.tsx';

import { jobApplicationQueries } from '../api/jobApplicationQueries.ts';
import { JobApplicationList } from './JobApplicationList.tsx';
import { JobApplicationListSkeleton } from './JobApplicationListSkeleton.tsx';
import { JobApplicationLoadError } from './JobApplicationLoadError.tsx';
import { NoJobApplications } from './NoJobApplications.tsx';

const PAGE_TITLE = 'Job applications';

export function JobApplicationListPage() {
  const { data, error, isFetching, refetch } = useQuery(
    jobApplicationQueries.list(),
  );
  const { shownError, keepErrorWhileRetrying } = useShownLoadError({
    error,
    isFetching,
  });

  function retryList() {
    keepErrorWhileRetrying();
    void refetch();
  }

  if (data !== undefined) {
    const { totalElements } = data.page;
    return (
      <PageContent>
        <PageTitle
          title={PAGE_TITLE}
          note={totalElements > 0 ? describeCount(totalElements) : undefined}
        />
        {totalElements > 0 ? (
          <JobApplicationList jobApplications={data.content} />
        ) : (
          <NoJobApplications />
        )}
      </PageContent>
    );
  }
  return (
    <PageContent>
      <PageTitle title={PAGE_TITLE} />
      {shownError === undefined ? (
        <JobApplicationListSkeleton />
      ) : (
        <JobApplicationLoadError
          reason={getLoadFailureReason(shownError)}
          failedMessage="Couldn't load your job applications."
          onRetry={retryList}
          isRetrying={isFetching}
        />
      )}
    </PageContent>
  );
}

function describeCount(count: number) {
  return count === 1 ? '1 job application' : `${count} job applications`;
}
