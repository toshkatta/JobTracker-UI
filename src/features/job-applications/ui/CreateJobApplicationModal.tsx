import { useNavigate } from '@tanstack/react-router';

import { roundDownToMinute } from '@/shared/time/instants.ts';
import { notify } from '@/shared/ui/notify.ts';

import { useCreateJobApplication } from '../api/jobApplicationMutations.ts';
import type { JobApplication } from '../domain/jobApplication.ts';
import type { ListSearch } from '../domain/listSearch.ts';
import {
  JobApplicationFormModal,
  type FormSaveResult,
  type FormSubmission,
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

  function showCreated({ id, company, position }: JobApplication) {
    void navigate({
      to: '/job-applications/$id',
      params: { id },
      state: { listSearch },
    }).then(() => {
      notify.success(`Added ${position} at ${company}`);
    });
  }

  // Even unchanged: the form's starting values are a Job Application to add.
  async function createJobApplication({
    request,
  }: FormSubmission): Promise<FormSaveResult> {
    const result = await mutateAsync(request);
    if (result.outcome === 'created') {
      return {
        outcome: 'done',
        afterClose: () => showCreated(result.jobApplication),
      };
    }
    return result;
  }

  return (
    <JobApplicationFormModal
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
