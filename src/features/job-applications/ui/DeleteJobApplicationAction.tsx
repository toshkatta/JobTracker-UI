import { useState } from 'react';

import { Button } from '@/shared/ui/Button.tsx';
import { Confirmation } from '@/shared/ui/Confirmation.tsx';
import { Trash2 } from '@/shared/ui/icons.ts';

import type { JobApplication } from '../domain/jobApplication.ts';
import { useDeleteAndLeave } from './useDeleteAndLeave.ts';

type DeleteJobApplicationActionProps = {
  jobApplication: JobApplication;
  isConfirmed: boolean;
  onConfirm: () => void;
};

export function DeleteJobApplicationAction({
  jobApplication,
  isConfirmed,
  onConfirm,
}: DeleteJobApplicationActionProps) {
  const { company, position } = jobApplication;
  const { deleteJobApplication, leavePage } = useDeleteAndLeave(jobApplication);
  const [isConfirming, setIsConfirming] = useState(false);

  function askToDelete() {
    // The page can be pressed again while the confirmation closes.
    if (!isConfirmed) {
      setIsConfirming(true);
    }
  }

  function confirmDelete() {
    onConfirm();
    void deleteJobApplication();
  }

  function leaveIfConfirmed() {
    if (isConfirmed) {
      void leavePage();
    }
  }

  return (
    <>
      <Button icon={Trash2} iconTone="red" onClick={askToDelete}>
        Delete
      </Button>
      <Confirmation
        isOpen={isConfirming}
        title="Delete this job application?"
        message={`${position} at ${company} and all its notes will be deleted. This can't be undone.`}
        cancelLabel="Cancel"
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onClose={() => setIsConfirming(false)}
        onClosed={leaveIfConfirmed}
      />
    </>
  );
}
