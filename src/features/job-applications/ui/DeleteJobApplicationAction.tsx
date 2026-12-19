import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import { Button } from '@/shared/ui/Button.tsx';
import {
  Confirmation,
  type ConfirmationResult,
} from '@/shared/ui/Confirmation.tsx';
import { Trash2 } from '@/shared/ui/icons.ts';
import { CANT_REACH_SERVER } from '@/shared/ui/messages.ts';
import { notify } from '@/shared/ui/notify.ts';

import {
  useDeleteJobApplication,
  type DeleteOutcome,
} from '../api/jobApplicationMutations.ts';
import { jobApplicationQueries } from '../api/jobApplicationQueries.ts';
import type { JobApplication } from '../domain/jobApplication.ts';
import { forgetMissingJobApplication } from './jobApplicationRoute.ts';

type DeleteJobApplicationActionProps = {
  jobApplication: JobApplication;
};

// The Delete button and the confirmation it opens.
export function DeleteJobApplicationAction({
  jobApplication,
}: DeleteJobApplicationActionProps) {
  const { id, company, position } = jobApplication;
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { mutateAsync } = useDeleteJobApplication();
  const [isConfirming, setIsConfirming] = useState(false);

  async function leaveDeletedJobApplication() {
    // Replaced, so back doesn't return to a Job Application that's gone.
    await navigate({ to: '/', replace: true });
    // Only once its page is gone, which would otherwise ask for it again.
    queryClient.removeQueries({
      queryKey: jobApplicationQueries.detail(id).queryKey,
    });
    notify.success(`Deleted ${position} at ${company}`);
  }

  async function leaveMissingJobApplication() {
    // A forced navigation: back skips the dead link, and no blocker asks.
    await navigate({ to: '/', replace: true, ignoreBlocker: true });
    forgetMissingJobApplication({ queryClient, id });
  }

  const confirmationResults = {
    deleted: {
      outcome: 'done',
      afterClose: () => void leaveDeletedJobApplication(),
    },
    notFound: {
      outcome: 'done',
      afterClose: () => void leaveMissingJobApplication(),
    },
    unreachable: { outcome: 'failed', message: CANT_REACH_SERVER },
    failed: {
      outcome: 'failed',
      message: "Couldn't delete the job application. Try again.",
    },
  } satisfies Record<DeleteOutcome, ConfirmationResult>;

  async function deleteJobApplication(): Promise<ConfirmationResult> {
    // A request that throws, rather than answering, is a failure the User can retry.
    const outcome = await mutateAsync(id).catch((): DeleteOutcome => 'failed');
    return confirmationResults[outcome];
  }

  return (
    <>
      <Button icon={Trash2} onClick={() => setIsConfirming(true)}>
        Delete
      </Button>
      <Confirmation
        isOpen={isConfirming}
        title="Delete this job application?"
        message={`${position} at ${company} and all its notes will be deleted. This can't be undone.`}
        cancelLabel="Cancel"
        confirmLabel="Delete"
        action={{ kind: 'async', run: deleteJobApplication }}
        onClose={() => setIsConfirming(false)}
      />
    </>
  );
}
