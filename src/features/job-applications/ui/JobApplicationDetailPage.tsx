import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';

import {
  getLoadFailureReason,
  isNotFoundFailure,
} from '@/shared/api/requestFailure.ts';
import { useShownLoadError } from '@/shared/api/useShownLoadError.ts';
import { ArrowLeft } from '@/shared/ui/icons.ts';
import { PageContent } from '@/shared/ui/PageContent.tsx';
import { SidePanelLayout } from '@/shared/ui/SidePanelLayout.tsx';
import { StandaloneLink } from '@/shared/ui/StandaloneLink.tsx';

import { jobApplicationQueries } from '../api/jobApplicationQueries.ts';
import { DeleteJobApplicationAction } from './DeleteJobApplicationAction.tsx';
import { JobApplicationDetails } from './JobApplicationDetails.tsx';
import { JobApplicationLoadError } from './JobApplicationLoadError.tsx';
import { forgetMissingJobApplication } from './jobApplicationRoute.ts';
import { useReturnListSearch } from './useReturnListSearch.ts';

type JobApplicationDetailPageProps = {
  id: string;
};

// The route's loader fetches the Job Application and leaves for the list when
// the API can't find it; the page leaves too when a later refetch can't.
export function JobApplicationDetailPage({
  id,
}: JobApplicationDetailPageProps) {
  const router = useRouter();
  const listSearch = useReturnListSearch();
  const { data, error, isFetching } = useQuery({
    ...jobApplicationQueries.detail(id),
    // The loader has just asked; asking again on mount would only repeat it.
    refetchOnMount: false,
    retryOnMount: false,
  });
  useLeaveWhenFoundMissing({ id, error });
  const { shownError, keepErrorWhileRetrying } = useShownLoadError({
    error,
    isFetching,
  });

  // Through the loader, so a retry the API answers with 404 leaves the page.
  function retryJobApplication() {
    keepErrorWhileRetrying();
    void router.invalidate();
  }

  return (
    <PageContent>
      <StandaloneLink to="/" search={listSearch} icon={ArrowLeft}>
        Back to the list
      </StandaloneLink>
      {data !== undefined && (
        <SidePanelLayout
          panel={
            <JobApplicationDetails
              jobApplication={data}
              actions={<DeleteJobApplicationAction jobApplication={data} />}
            />
          }
        >
          {/* The Notes spec renders here. */}
          <section aria-label="Notes" />
        </SidePanelLayout>
      )}
      {data === undefined && shownError !== undefined && (
        <JobApplicationLoadError
          reason={getLoadFailureReason(shownError)}
          failedMessage="Couldn't load this job application."
          onRetry={retryJobApplication}
          isRetrying={isFetching}
        />
      )}
    </PageContent>
  );
}

// A background refetch, as when the User switches back to the tab, can find it
// deleted elsewhere; only the page on screen sees that answer.
function useLeaveWhenFoundMissing({
  id,
  error,
}: {
  id: string;
  error: Error | null;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const isMissing = isNotFoundFailure(error);

  useEffect(() => {
    if (!isMissing) {
      return;
    }
    forgetMissingJobApplication({ queryClient, id });
    // A forced navigation: back skips the dead link, and no blocker asks.
    void navigate({ to: '/', replace: true, ignoreBlocker: true });
  }, [isMissing, queryClient, id, navigate]);
}
