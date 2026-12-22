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
import type { JobApplication } from '../domain/jobApplication.ts';
import { removeJobApplicationQueries } from './jobApplicationRoute.ts';
import { useLeaveMissingJobApplication } from './useLeaveMissingJobApplication.ts';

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
  const leaveMissingJobApplication = useLeaveMissingJobApplication();
  const [isConfirming, setIsConfirming] = useState(false);

  async function leaveDeletedJobApplication() {
    // Replaced, so back doesn't return to a Job Application that's gone, and
    // forced: a half-written Note can't be saved to it anymore.
    await navigate({ to: '/', replace: true, ignoreBlocker: true });
    removeJobApplicationQueries({ queryClient, id });
    notify.success(`Deleted ${position} at ${company}`);
  }

  const confirmationResults = {
    deleted: {
      outcome: 'done',
      afterClose: () => void leaveDeletedJobApplication(),
    },
    notFound: {
      outcome: 'done',
      afterClose: () => void leaveMissingJobApplication(id),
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
      <Button
        icon={Trash2}
        iconTone="red"
        onClick={() => setIsConfirming(true)}
      >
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
