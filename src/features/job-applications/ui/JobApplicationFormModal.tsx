import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, type Resolver } from 'react-hook-form';

import { watchForSessionEnd } from '@/features/auth/index.ts';
import {
  mapProblemToFormErrors,
  type Problem,
} from '@/shared/api/problemErrors.ts';
import { DateTimeField } from '@/shared/ui/DateTimeField.tsx';
import { FormModal } from '@/shared/ui/FormModal.tsx';
import { CANT_REACH_SERVER } from '@/shared/ui/messages.ts';
import { Select } from '@/shared/ui/Select.tsx';
import { TextField } from '@/shared/ui/TextField.tsx';
import { ToneIcon } from '@/shared/ui/ToneIcon.tsx';
import { useOpenCount } from '@/shared/ui/useOpenCount.ts';

import { STATUSES } from '../domain/jobApplication.ts';
import {
  APPLIED_ON_ERROR,
  createJobApplicationFormSchema,
  JOB_APPLICATION_FIELDS,
  type JobApplicationFormValues,
  type JobApplicationRequest,
} from '../domain/jobApplicationForm.ts';
import { statusBadges } from '../domain/statusBadges.ts';
import { SalaryField } from './SalaryField.tsx';

// Done: the modal closes, then `afterClose` runs, unless the session has ended.
// Unchanged: it only closes. After a failure it stays open for another try.
export type FormSaveResult =
  | { outcome: 'done'; afterClose: () => void }
  | { outcome: 'unchanged' }
  | { outcome: 'rejected'; problem: Problem }
  | { outcome: 'unreachable' }
  | { outcome: 'failed' };

// Unsaved changes: the values differ from the ones the form opened with.
export type FormSubmission = {
  request: JobApplicationRequest;
  hasUnsavedChanges: boolean;
};

type JobApplicationFormModalProps = {
  isOpen: boolean;
  title: string;
  submitLabel: string;
  // Read once, when the form opens.
  getDefaultValues: () => JobApplicationFormValues;
  save: (submission: FormSubmission) => Promise<FormSaveResult>;
  onRequestClose: () => void;
};

const FAILED_MESSAGE = "Couldn't save the job application. Try again.";

// No answer: it may have been saved anyway, so another try may add a second
// one, which the spec accepts.
const failureMessages = {
  unreachable: CANT_REACH_SERVER,
  failed: FAILED_MESSAGE,
} satisfies Record<'unreachable' | 'failed', string>;

const statusOptions = STATUSES.map((status) => {
  const { label, tone, icon } = statusBadges[status];
  return {
    value: status,
    text: label,
    content: <ToneIcon tone={tone} icon={icon} />,
  };
});

// Applied On can't be later than the moment the form is submitted.
const resolveAtSubmit: Resolver<
  JobApplicationFormValues,
  unknown,
  JobApplicationRequest
> = (values, context, options) =>
  zodResolver(createJobApplicationFormSchema({ now: new Date() }))(
    values,
    context,
    options,
  );

// The Job Application form in a modal, for creating and editing one. It stays
// mounted while closed, so it can animate out, and each opening starts afresh.
export function JobApplicationFormModal(props: JobApplicationFormModalProps) {
  const openCount = useOpenCount(props.isOpen);
  return <JobApplicationForm key={openCount} {...props} />;
}

function JobApplicationForm({
  isOpen,
  title,
  submitLabel,
  getDefaultValues,
  save,
  onRequestClose,
}: JobApplicationFormModalProps) {
  const [afterClose, setAfterClose] = useState<() => void>();
  const [defaultValues] = useState(getDefaultValues);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({ resolver: resolveAtSubmit, defaultValues });

  async function saveJobApplication(request: JobApplicationRequest) {
    const hasSessionEnded = watchForSessionEnd();
    // A request that throws, rather than answering, can be tried again.
    const result = await save({ request, hasUnsavedChanges: isDirty }).catch(
      (): FormSaveResult => ({
        outcome: 'failed',
      }),
    );
    if (result.outcome === 'unchanged') {
      onRequestClose();
      return;
    }
    if (result.outcome === 'done') {
      if (!(await hasSessionEnded())) {
        closeThen({ followUp: result.afterClose, hasSessionEnded });
      }
      return;
    }
    if (result.outcome === 'rejected') {
      showBackendErrors(result.problem);
      return;
    }
    setError('root', { message: failureMessages[result.outcome] });
  }

  function closeThen({
    followUp,
    hasSessionEnded,
  }: {
    followUp: () => void;
    hasSessionEnded: () => Promise<boolean>;
  }) {
    setAfterClose(() => async () => {
      // Only now: the opener has the focus back while the modal animates out, and
      // a second press of Enter would open the form again.
      onRequestClose();
      // Again: the session can end while the modal animates out.
      if (!(await hasSessionEnded())) {
        followUp();
      }
    });
  }

  // A 400 that names no field the form has, such as a value the API couldn't
  // read, gets the form's own message rather than the API's.
  function showBackendErrors(problem: Problem) {
    const { fieldErrors } = mapProblemToFormErrors({
      problem,
      fields: JOB_APPLICATION_FIELDS,
    });
    if (fieldErrors.length === 0) {
      setError('root', { message: FAILED_MESSAGE });
    }
    fieldErrors.forEach(({ field, message }, index) => {
      setError(field, { message }, { shouldFocus: index === 0 });
    });
  }

  return (
    <FormModal
      isOpen={isOpen && afterClose === undefined}
      title={title}
      onRequestClose={onRequestClose}
      onClosed={afterClose}
      onSubmit={handleSubmit(saveJobApplication)}
      submitLabel={submitLabel}
      isSubmitting={isSubmitting}
      hasUnsavedChanges={isDirty}
      formError={errors.root?.message}
    >
      <TextField
        {...register('company')}
        label="Company"
        autoComplete="off"
        error={errors.company?.message}
      />
      <TextField
        {...register('position')}
        label="Position"
        autoComplete="off"
        error={errors.position?.message}
      />
      <Controller
        control={control}
        name="status"
        render={({ field }) => (
          <Select
            {...field}
            label="Status"
            options={statusOptions}
            error={errors.status?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="appliedOn"
        render={({ field }) => (
          <DateTimeField
            {...field}
            label="Applied On"
            canBeLaterThanNow={false}
            requiredError={APPLIED_ON_ERROR}
            error={errors.appliedOn?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="salary"
        render={({ field }) => (
          <SalaryField
            {...field}
            label="Salary"
            hint="Optional, gross per year, in whole euros."
            error={errors.salary?.message}
          />
        )}
      />
    </FormModal>
  );
}
