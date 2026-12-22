import { useQuery } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

import { noteQueries, NotesSection } from '@/features/notes/index.ts';
import {
  getLoadFailureReason,
  isNotFoundFailure,
} from '@/shared/api/requestFailure.ts';
import { useShownLoadError } from '@/shared/api/useShownLoadError.ts';
import { ArrowLeft } from '@/shared/ui/icons.ts';
import { PageContent } from '@/shared/ui/PageContent.tsx';
import { RequestLoadError } from '@/shared/ui/RequestLoadError.tsx';
import { SidePanelLayout } from '@/shared/ui/SidePanelLayout.tsx';
import { StandaloneLink } from '@/shared/ui/StandaloneLink.tsx';

import {
  isGoneAfterDelete,
  useDeleteJobApplication,
} from '../api/jobApplicationMutations.ts';
import { jobApplicationQueries } from '../api/jobApplicationQueries.ts';
import { DeleteJobApplicationAction } from './DeleteJobApplicationAction.tsx';
import { EditJobApplicationAction } from './EditJobApplicationAction.tsx';
import { JobApplicationDetails } from './JobApplicationDetails.tsx';
import { useLeaveMissingJobApplication } from './useLeaveMissingJobApplication.ts';
import { useReturnListSearch } from './useReturnListSearch.ts';

type JobApplicationDetailPageProps = {
  id: string;
};

// The route's loader leaves for the list when the API can't find the Job
// Application; the page leaves too when a later answer says it's missing.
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
  // The section's own request, shared: its 404 means the Job Application is gone.
  const { error: notesError } = useQuery({
    ...noteQueries.list(id),
    enabled: data !== undefined,
  });
  const [hasNoteSaveFoundItMissing, setHasNoteSaveFoundItMissing] =
    useState(false);
  // Only a delete confirmed on this visit counts: once the User leaves, an
  // earlier one's confirmation is gone, so it can't send them to the list.
  const {
    mutateAsync: deleteJobApplication,
    isPending: isBeingDeleted,
    data: deleteOutcome,
  } = useDeleteJobApplication();
  const isDeletedOrBeingDeleted =
    isBeingDeleted || isGoneAfterDelete(deleteOutcome);
  // One condition, so leaving and its toast happen once when several find out.
  useLeaveWhenMissing({
    id,
    isMissing:
      isNotFoundFailure(error) ||
      isNotFoundFailure(notesError) ||
      hasNoteSaveFoundItMissing,
    isDeletedOrBeingDeleted,
  });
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
              actions={
                <>
                  <EditJobApplicationAction jobApplication={data} />
                  <DeleteJobApplicationAction
                    jobApplication={data}
                    deleteJobApplication={deleteJobApplication}
                  />
                </>
              }
            />
          }
        >
          <NotesSection
            jobApplicationId={id}
            onJobApplicationMissing={() => setHasNoteSaveFoundItMissing(true)}
          />
        </SidePanelLayout>
      )}
      {data === undefined && shownError !== undefined && (
        <RequestLoadError
          reason={getLoadFailureReason(shownError)}
          failedMessage="Couldn't load this job application."
          onRetry={retryJobApplication}
          isRetrying={isFetching}
        />
      )}
    </PageContent>
  );
}

// A request after the loader's, for its Notes or on switching back to the tab,
// can find it deleted elsewhere; only the page on screen sees that answer.
function useLeaveWhenMissing({
  id,
  isMissing,
  isDeletedOrBeingDeleted,
}: {
  id: string;
  isMissing: boolean;
  // The User's own delete on this page, which leaves for the list with its own
  // toast.
  isDeletedOrBeingDeleted: boolean;
}) {
  const leaveMissingJobApplication = useLeaveMissingJobApplication();

  useEffect(() => {
    if (isMissing && !isDeletedOrBeingDeleted) {
      void leaveMissingJobApplication(id);
    }
  }, [isMissing, isDeletedOrBeingDeleted, id, leaveMissingJobApplication]);
}
