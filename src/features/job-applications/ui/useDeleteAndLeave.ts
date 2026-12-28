import { useQueryClient } from '@tanstack/react-query';
import { useRouter, type RegisteredRouter } from '@tanstack/react-router';
import { useRef } from 'react';

import { watchForSessionEnd } from '@/features/auth/index.ts';
import { notify } from '@/shared/ui/notify.ts';

import {
  isGoneAfterDelete,
  useDeleteJobApplication,
  type DeleteOutcome,
} from '../api/jobApplicationMutations.ts';
import type { JobApplication } from '../domain/jobApplication.ts';
import {
  notifyJobApplicationMissing,
  removeJobApplicationQueries,
} from './jobApplicationRoute.ts';

// What follows confirming the delete on the detail page: the request, which
// outlives the page, and leaving for the list, which doesn't wait for it.
export function useDeleteAndLeave({ id, company, position }: JobApplication) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { mutateAsync } = useDeleteJobApplication();
  const reportPageLeftRef = useRef<() => void>(undefined);

  const followUps = {
    deleted: () => notify.success(`Deleted ${position} at ${company}`),
    notFound: notifyJobApplicationMissing,
    // They name it: the User has moved on, and may have deleted several.
    unreachable: () =>
      notify.error(
        `Couldn't delete ${position} at ${company}. Check your connection.`,
      ),
    failed: () =>
      notify.error(`Couldn't delete ${position} at ${company}. Try again.`),
  } satisfies Record<DeleteOutcome, () => void>;

  async function deleteJobApplication() {
    const pageLeft = new Promise<void>((resolve) => {
      reportPageLeftRef.current = resolve;
    });
    const hasSessionEnded = watchForSessionEnd();
    const outcome = await mutateAsync(id).catch((): DeleteOutcome => 'failed');
    if (!(await hasSessionEnded())) {
      followUps[outcome]();
    }
    if (isGoneAfterDelete(outcome)) {
      await pageLeft;
      removeJobApplicationQueries({ queryClient, id });
    }
  }

  async function leavePage() {
    if (isPageStillOpen({ router, id })) {
      // Replaced, so back doesn't return to a Job Application that's gone, and
      // forced: a half-written Note goes with it.
      await router.navigate({ to: '/', replace: true, ignoreBlocker: true });
    } else {
      await waitForPendingNavigation(router);
    }
    reportPageLeftRef.current?.();
  }

  return { deleteJobApplication, leavePage };
}

// False once the User has gone elsewhere, even while the next page still loads.
function isPageStillOpen({
  router,
  id,
}: {
  router: RegisteredRouter;
  id: string;
}) {
  // Not compared whole: the URL may have capitals or a trailing slash.
  return router.latestLocation.pathname.toLowerCase().includes(id);
}

// The page the User is leaving stays on screen until the next one has loaded.
async function waitForPendingNavigation(router: RegisteredRouter) {
  if (router.state.status !== 'pending') {
    return;
  }
  await new Promise<void>((resolve) => {
    const unsubscribe = router.subscribe('onResolved', () => {
      unsubscribe();
      resolve();
    });
  });
}
