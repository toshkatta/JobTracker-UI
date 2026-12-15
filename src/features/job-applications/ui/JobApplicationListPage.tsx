import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { getRequestFailureReason } from '@/shared/api/requestFailure.ts';
import { PageContent } from '@/shared/ui/PageContent.tsx';
import { PageTitle } from '@/shared/ui/PageTitle.tsx';

import { jobApplicationQueries } from '../api/jobApplicationQueries.ts';
import { JobApplicationList } from './JobApplicationList.tsx';
import { JobApplicationListError } from './JobApplicationListError.tsx';
import { JobApplicationListSkeleton } from './JobApplicationListSkeleton.tsx';
import { NoJobApplications } from './NoJobApplications.tsx';

const PAGE_TITLE = 'Job applications';

export function JobApplicationListPage() {
  const { data, error, isFetching, refetch } = useQuery(
    jobApplicationQueries.list(),
  );
  // A query with no data clears its error when it refetches, so the error
  // state keeps the one being retried until the retry settles.
  const [retriedError, setRetriedError] = useState<Error>();
  const shownError = error ?? (isFetching ? retriedError : undefined);

  function retryList() {
    setRetriedError(error ?? undefined);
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
        <JobApplicationListError
          reason={getRequestFailureReason(shownError)}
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
