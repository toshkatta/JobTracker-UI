import type { QueryClient } from '@tanstack/react-query';
import { redirect } from '@tanstack/react-router';

import { noteQueries } from '@/features/notes/index.ts';
import { isNotFoundFailure } from '@/shared/api/requestFailure.ts';
import { notify } from '@/shared/ui/notify.ts';

import { isJobApplicationBeingDeleted } from '../api/jobApplicationMutations.ts';
import { jobApplicationQueries } from '../api/jobApplicationQueries.ts';
import { isJobApplicationId } from '../domain/jobApplicationId.ts';

// What the detail route's beforeLoad and loader hand over.
type JobApplicationRouteContext = {
  queryClient: QueryClient;
  // From the URL, so it may not be an id at all.
  id: string;
};

// The API answers a malformed id with 400, which would leave a retry that
// fails forever, so such an id never reaches it.
export function leaveMalformedJobApplicationId({
  queryClient,
  id,
}: JobApplicationRouteContext) {
  if (!isJobApplicationId(id)) {
    throw redirectFromMissingJobApplication({ queryClient, id });
  }
}

// Back or forward can reach it while the User's own delete is unanswered. No
// toast: the delete's own is on its way.
export function leaveJobApplicationBeingDeleted({
  queryClient,
  id,
}: JobApplicationRouteContext) {
  if (isJobApplicationBeingDeleted({ queryClient, id })) {
    throw redirect({ to: '/' });
  }
}

// Asks on every visit, even with a cached copy, so one deleted elsewhere since
// leaves for the list. Other failures stay in the cache for the page to show.
export async function fetchJobApplicationOrLeave({
  queryClient,
  id,
}: JobApplicationRouteContext) {
  const isMissing = await queryClient
    .fetchQuery(jobApplicationQueries.detail(id))
    .then(
      () => false,
      (error: unknown) => isNotFoundFailure(error),
    );
  if (isMissing) {
    throw redirectFromMissingJobApplication({ queryClient, id });
  }
}

function redirectFromMissingJobApplication({
  queryClient,
  id,
}: JobApplicationRouteContext) {
  forgetMissingJobApplication({ queryClient, id });
  // A redirect replaces the URL and passes any blocker: a forced navigation.
  return redirect({ to: '/' });
}

// The API answers another User's Job Application with 404 too, so the toast
// never says "not yours".
export function forgetMissingJobApplication({
  queryClient,
  id,
}: JobApplicationRouteContext) {
  removeJobApplicationQueries({ queryClient, id });
  notifyJobApplicationMissing();
}

export function notifyJobApplicationMissing() {
  notify.info("Couldn't find that job application. It may have been deleted.");
}

// Call once the detail page is gone, which would otherwise ask for both again.
export function removeJobApplicationQueries({
  queryClient,
  id,
}: JobApplicationRouteContext) {
  queryClient.removeQueries({
    queryKey: jobApplicationQueries.detail(id).queryKey,
  });
  queryClient.removeQueries({ queryKey: noteQueries.list(id).queryKey });
}
