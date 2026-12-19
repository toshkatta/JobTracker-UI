import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import { roundDownToMinute } from '@/shared/time/instants.ts';
import { notify } from '@/shared/ui/notify.ts';

import {
  useCreateJobApplication,
  type CreateOutcome,
} from '../api/jobApplicationMutations.ts';
import type { JobApplicationRequest } from '../domain/jobApplicationForm.ts';
import type { ListSearch } from '../domain/listSearch.ts';
import {
  JobApplicationFormModal,
  type FormSaveResult,
} from './JobApplicationFormModal.tsx';

type CreateJobApplicationModalProps = {
  isOpen: boolean;
  onRequestClose: () => void;
  // The list view behind the modal, for the new detail page's way back.
  listSearch: ListSearch;
};

export function CreateJobApplicationModal({
  isOpen,
  onRequestClose,
  listSearch,
}: CreateJobApplicationModalProps) {
  const navigate = useNavigate();
  const { mutateAsync } = useCreateJobApplication();
  const openCount = useOpenCount(isOpen);

  function showCreated({
    id,
    company,
    position,
  }: Extract<CreateOutcome, { outcome: 'created' }>['jobApplication']) {
    // In place of the modal's history entry, so back returns to the list.
    void navigate({
      to: '/job-applications/$id',
      params: { id },
      replace: true,
      state: { listSearch },
    }).then(() => {
      notify.success(`Added ${position} at ${company}`);
    });
  }

  async function createJobApplication(
    request: JobApplicationRequest,
  ): Promise<FormSaveResult> {
    const result = await mutateAsync(request);
    if (result.outcome === 'created') {
      return {
        outcome: 'saved',
        afterClose: () => showCreated(result.jobApplication),
      };
    }
    return result;
  }

  return (
    <JobApplicationFormModal
      key={openCount}
      isOpen={isOpen}
      title="New job application"
      submitLabel="Add job application"
      // When the form opens, so Applied On starts at that moment.
      getDefaultValues={() => ({
        company: '',
        position: '',
        status: 'APPLIED',
        appliedOn: roundDownToMinute(new Date()),
        salary: '',
      })}
      save={createJobApplication}
      onRequestClose={onRequestClose}
    />
  );
}

// How many times the modal has opened: it stays mounted while closed, so it
// can animate out, and each opening starts a new form.
function useOpenCount(isOpen: boolean) {
  const [openCount, setOpenCount] = useState(isOpen ? 1 : 0);
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setOpenCount(openCount + 1);
    }
  }
  return openCount;
}
