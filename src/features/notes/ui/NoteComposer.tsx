import type { SubmitEvent } from 'react';

import { watchForSessionEnd } from '@/features/auth/index.ts';
import { Button } from '@/shared/ui/Button.tsx';
import { Card } from '@/shared/ui/Card.tsx';
import { Checkbox } from '@/shared/ui/Checkbox.tsx';
import { ErrorMessage } from '@/shared/ui/ErrorMessage.tsx';
import { Form } from '@/shared/ui/Form.tsx';
import { FormFooter } from '@/shared/ui/FormFooter.tsx';
import { notify } from '@/shared/ui/notify.ts';
import { useUnsavedChangesGuard } from '@/shared/ui/useUnsavedChangesGuard.ts';

import { useAddNote, type AddNoteOutcome } from '../api/noteMutations.ts';
import { EMPTY_NOTE_FORM, type NoteRequest } from '../domain/noteForm.ts';
import { NoteContentField } from './NoteContentField.tsx';
import { useNoteForm } from './useNoteForm.ts';

type NoteComposerProps = {
  jobApplicationId: string;
  onJobApplicationMissing: () => void;
  onNoteChangeSettled: () => void;
};

export function NoteComposer({
  jobApplicationId,
  onJobApplicationMissing,
  onNoteChangeSettled,
}: NoteComposerProps) {
  const { mutateAsync } = useAddNote({ onSettled: onNoteChangeSettled });
  const {
    form: {
      register,
      control,
      handleSubmit,
      reset,
      setFocus,
      formState: { errors, isSubmitting, isDirty },
    },
    showFailure,
  } = useNoteForm({ defaultValues: EMPTY_NOTE_FORM });
  useUnsavedChangesGuard({
    isOpen: true,
    hasUnsavedChanges: isDirty,
    isSubmitting,
    close: reset,
  });

  async function submitNote(event: SubmitEvent<HTMLFormElement>) {
    const hasSessionEnded = watchForSessionEnd();
    let isAdded = false;
    await handleSubmit(async (request) => {
      isAdded = await addNote({ request, hasSessionEnded });
    })(event);
    // Only once the submit has settled, which would otherwise mark the empty
    // form submitted, and so validate the next Note while it's being typed.
    if (isAdded) {
      // First: a reset form can't find its fields until it renders again.
      setFocus('content');
      reset();
      if (!(await hasSessionEnded())) {
        notify.success('Note added');
      }
    }
  }

  async function addNote({
    request,
    hasSessionEnded,
  }: {
    request: NoteRequest;
    hasSessionEnded: () => Promise<boolean>;
  }) {
    // A request that throws, rather than answering, can be tried again.
    const result = await mutateAsync({ jobApplicationId, request }).catch(
      (): AddNoteOutcome => ({ outcome: 'failed' }),
    );
    if (result.outcome === 'added') {
      return true;
    }
    if (result.outcome === 'jobApplicationNotFound') {
      if (!(await hasSessionEnded())) {
        onJobApplicationMissing();
      }
      return false;
    }
    showFailure(result);
    return false;
  }

  return (
    <Card>
      <Form onSubmit={(event) => void submitNote(event)}>
        {errors.root?.message !== undefined && (
          <ErrorMessage>{errors.root.message}</ErrorMessage>
        )}
        <NoteContentField
          control={control}
          label="New note"
          isLocked={isSubmitting}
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
