import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import { watchForSessionEnd } from '@/features/auth/index.ts';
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
import type { useCreateFormState } from './useCreateFormState.ts';

type CreateJobApplicationModalProps = {
  form: ReturnType<typeof useCreateFormState>;
  // The list view behind the modal, for the new detail page's way back.
  listSearch: ListSearch;
};

export function CreateJobApplicationModal({
  form,
  listSearch,
}: CreateJobApplicationModalProps) {
  const navigate = useNavigate();
  const { mutateAsync } = useCreateJobApplication();
  const [isPageOpening, setIsPageOpening] = useState(false);

  async function showCreated({ id, company, position }: JobApplication) {
    const hasSessionEnded = watchForSessionEnd();
    // The User may be adding another one by now, which leaving would lose.
    if (!form.isOpenNow()) {
      await openPage(id);
    }
    if (!(await hasSessionEnded())) {
      notify.success(`Added ${position} at ${company}`);
    }
  }

  async function openPage(id: string) {
    // No form may open until the page has: it would go with the list, and what
    // was typed in it too.
    setIsPageOpening(true);
    await navigate({
      to: '/job-applications/$id',
      params: { id },
      state: { listSearch },
    });
    // If the User changed the list's view meanwhile, the list stays, and its
    // form must be able to open again.
    form.close();
    setIsPageOpening(false);
  }

  // Even unchanged: the form's starting values are a Job Application to add.
  async function createJobApplication({
    request,
  }: FormSubmission): Promise<FormSaveResult> {
    const result = await mutateAsync(request);
    if (result.outcome === 'created') {
      return {
        outcome: 'done',
        afterClose: () => void showCreated(result.jobApplication),
      };
    }
    return result;
  }

  return (
    <JobApplicationFormModal
      isOpen={form.isOpen && !isPageOpening}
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
      onRequestClose={form.close}
    />
  );
}
