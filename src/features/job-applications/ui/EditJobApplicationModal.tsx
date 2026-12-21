import { notify } from '@/shared/ui/notify.ts';

import { useEditJobApplication } from '../api/jobApplicationMutations.ts';
import type { JobApplication } from '../domain/jobApplication.ts';
import {
  keepSavedAppliedOn,
  toJobApplicationFormValues,
} from '../domain/jobApplicationForm.ts';
import {
  JobApplicationFormModal,
  type FormSaveResult,
  type FormSubmission,
} from './JobApplicationFormModal.tsx';
import { useLeaveMissingJobApplication } from './useLeaveMissingJobApplication.ts';

type EditJobApplicationModalProps = {
  isOpen: boolean;
  // The whole record: the API replaces every field.
  jobApplication: JobApplication;
  // Asked to close, or closed after saving.
  onClose: () => void;
};

export function EditJobApplicationModal({
  isOpen,
  jobApplication,
  onClose,
}: EditJobApplicationModalProps) {
  const { mutateAsync } = useEditJobApplication();
  const leaveMissingJobApplication = useLeaveMissingJobApplication();

  function showSaved({ company, position }: JobApplication) {
    onClose();
    notify.success(`Saved changes to ${position} at ${company}`);
  }

  async function editJobApplication({
    request,
    hasUnsavedChanges,
  }: FormSubmission): Promise<FormSaveResult> {
    // The API moves Last Updated on every save, even an unchanged one.
    if (!hasUnsavedChanges) {
      return { outcome: 'done', afterClose: onClose };
    }
    const { id } = jobApplication;
    const result = await mutateAsync({
      id,
      request: keepSavedAppliedOn({ request, saved: jobApplication }),
    });
    if (result.outcome === 'edited') {
      return {
        outcome: 'done',
        afterClose: () => showSaved(result.jobApplication),
      };
    }
    if (result.outcome === 'notFound') {
      return {
        outcome: 'done',
        afterClose: () => void leaveMissingJobApplication(id),
      };
    }
    return result;
  }

  return (
    <JobApplicationFormModal
      isOpen={isOpen}
      title="Edit job application"
      submitLabel="Save changes"
      getDefaultValues={() => toJobApplicationFormValues(jobApplication)}
      save={editJobApplication}
      onRequestClose={onClose}
    />
  );
}
