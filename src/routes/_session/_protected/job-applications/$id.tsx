import { createFileRoute } from '@tanstack/react-router';

import {
  fetchJobApplicationOrLeave,
  JobApplicationDetailPage,
  leaveMalformedJobApplicationId,
} from '@/features/job-applications/index.ts';
import { PageLoading } from '@/shared/ui/PageLoading.tsx';
import { SPINNER_DELAY_MS } from '@/shared/ui/Spinner.tsx';

export const Route = createFileRoute(
  '/_session/_protected/job-applications/$id',
)({
  beforeLoad: ({ context: { queryClient }, params: { id } }) => {
    leaveMalformedJobApplicationId({ queryClient, id });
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
