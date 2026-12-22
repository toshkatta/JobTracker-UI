import { zodResolver } from '@hookform/resolvers/zod';
import type { SubmitEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import {
  mapProblemToFormErrors,
  type Problem,
} from '@/shared/api/problemErrors.ts';
import { Button } from '@/shared/ui/Button.tsx';
import { Card } from '@/shared/ui/Card.tsx';
import { Checkbox } from '@/shared/ui/Checkbox.tsx';
import { DiscardConfirmation } from '@/shared/ui/DiscardConfirmation.tsx';
import { ErrorMessage } from '@/shared/ui/ErrorMessage.tsx';
import { Form } from '@/shared/ui/Form.tsx';
import { FormFooter } from '@/shared/ui/FormFooter.tsx';
import { CANT_REACH_SERVER } from '@/shared/ui/messages.ts';
import { notify } from '@/shared/ui/notify.ts';
import { RemainingCharacters } from '@/shared/ui/RemainingCharacters.tsx';
import { Textarea } from '@/shared/ui/Textarea.tsx';
import { useUnsavedChangesGuard } from '@/shared/ui/useUnsavedChangesGuard.ts';

import { useAddNote, type AddNoteOutcome } from '../api/noteMutations.ts';
import {
  EMPTY_NOTE_FORM,
  NOTE_FIELDS,
  NOTE_MAX_LENGTH,
  noteFormSchema,
  type NoteRequest,
} from '../domain/noteForm.ts';

type NoteComposerProps = {
  jobApplicationId: string;
  onJobApplicationMissing: () => void;
};

const FAILED_MESSAGE = "Couldn't save the note. Try again.";

const failureMessages = {
  unreachable: CANT_REACH_SERVER,
  failed: FAILED_MESSAGE,
} satisfies Record<'unreachable' | 'failed', string>;

export function NoteComposer({
  jobApplicationId,
  onJobApplicationMissing,
}: NoteComposerProps) {
  const { mutateAsync } = useAddNote();
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(noteFormSchema),
    defaultValues: EMPTY_NOTE_FORM,
  });
  const content = useWatch({ control, name: 'content' });
  const guard = useUnsavedChangesGuard({
    isOpen: true,
    hasUnsavedChanges: isDirty,
    isSubmitting,
    close: reset,
  });

  async function submitNote(event: SubmitEvent<HTMLFormElement>) {
    let isAdded = false;
    await handleSubmit(async (request) => {
      isAdded = await addNote(request);
    })(event);
    // Only once the submit has settled, which would otherwise mark the empty
    // form submitted, and so validate the next Note while it's being typed.
    if (isAdded) {
      // First: a reset form can't find its fields until it renders again.
      setFocus('content');
      reset();
      notify.success('Note added');
    }
  }

  async function addNote(request: NoteRequest) {
    // A request that throws, rather than answering, can be tried again.
    const result = await mutateAsync({ jobApplicationId, request }).catch(
      (): AddNoteOutcome => ({ outcome: 'failed' }),
    );
    if (result.outcome === 'added') {
      return true;
    }
    if (result.outcome === 'rejected') {
      showBackendErrors(result.problem);
      return false;
    }
    if (result.outcome === 'jobApplicationNotFound') {
      onJobApplicationMissing();
      return false;
    }
    setError('root', { message: failureMessages[result.outcome] });
    return false;
  }

  // A 400 that names no field the form has gets the form's own message rather
  // than the API's.
  function showBackendErrors(problem: Problem) {
    const { fieldErrors } = mapProblemToFormErrors({
      problem,
      fields: NOTE_FIELDS,
    });
    if (fieldErrors.length === 0) {
      setError('root', { message: FAILED_MESSAGE });
    }
    fieldErrors.forEach(({ field, message }) => {
      setError(field, { message }, { shouldFocus: true });
    });
  }

  return (
    <Card>
      <DiscardConfirmation guard={guard} />
      <Form onSubmit={(event) => void submitNote(event)}>
        {errors.root?.message !== undefined && (
          <ErrorMessage>{errors.root.message}</ErrorMessage>
        )}
        <Textarea
          {...register('content')}
          label="New note"
          corner={
            <RemainingCharacters text={content} maxLength={NOTE_MAX_LENGTH} />
          }
          // Locked while saving, as the flag is: a change made then would be
          // cleared with the saved Note.
          readOnly={isSubmitting}
          error={errors.content?.message}
        />
        <FormFooter>
          <Checkbox
            {...register('important')}
            label="Important"
            disabled={isSubmitting}
          />
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            Add note
          </Button>
        </FormFooter>
      </Form>
    </Card>
  );
}
