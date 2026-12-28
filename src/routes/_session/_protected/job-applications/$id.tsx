import { createFileRoute } from '@tanstack/react-router';

import {
  fetchJobApplicationOrLeave,
  JobApplicationDetailPage,
  leaveJobApplicationBeingDeleted,
  leaveMalformedJobApplicationId,
} from '@/features/job-applications/index.ts';
import { PageLoading } from '@/shared/ui/PageLoading.tsx';
import { SPINNER_DELAY_MS } from '@/shared/ui/Spinner.tsx';

export const Route = createFileRoute(
  '/_session/_protected/job-applications/$id',
)({
  // The API reads an id in either case and answers in lower case. One spelling
  // gives every cached query one key.
  params: { parse: ({ id }) => ({ id: id.toLowerCase() }) },
  beforeLoad: ({ context: { queryClient }, params: { id } }) => {
    leaveMalformedJobApplicationId({ queryClient, id });
    leaveJobApplicationBeingDeleted({ queryClient, id });
  },
  loader: ({ context: { queryClient }, params: { id } }) =>
    fetchJobApplicationOrLeave({ queryClient, id }),
  pendingMs: SPINNER_DELAY_MS,
  pendingComponent: () => <PageLoading label="Loading the job application" />,
  component: JobApplicationDetailRoute,
});

function JobApplicationDetailRoute() {
  const { id } = Route.useParams();
  // Another Job Application gets a fresh page, never this one's open modals.
  return <JobApplicationDetailPage key={id} id={id} />;
}
