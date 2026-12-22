import { useState, type RefObject } from 'react';

import { Checkbox } from '@/shared/ui/Checkbox.tsx';
import { FormModal } from '@/shared/ui/FormModal.tsx';
import { notify } from '@/shared/ui/notify.ts';
import { useOpenCount } from '@/shared/ui/useOpenCount.ts';

import {
  useEditNote,
  useFlagFoundNoteMissingCheck,
  type SaveNoteOutcome,
} from '../api/noteMutations.ts';
import type { Note } from '../domain/note.ts';
import type { NoteRequest } from '../domain/noteForm.ts';
import { NoteContentField } from './NoteContentField.tsx';
import { notifyNoteMissing } from './notifyNoteMissing.ts';
import { useNoteForm } from './useNoteForm.ts';

type EditNoteModalProps = {
  isOpen: boolean;
  // As it was when the modal opened, though a reload may change it meanwhile.
  note: Note;
  // Asked to close, or nothing is left to save.
  onClose: () => void;
  // Gets focus after closing if the Note was deleted: the button that opened
  // this went with it.
  focusTargetWithoutNote: RefObject<HTMLElement | null>;
  onJobApplicationMissing: () => void;
};

// Stays mounted while closed, so it can animate out.
export function EditNoteModal(props: EditNoteModalProps) {
  const openCount = useOpenCount(props.isOpen);
  return <EditNoteForm key={openCount} {...props} />;
}

function EditNoteForm({
  isOpen,
  note,
  onClose,
  focusTargetWithoutNote,
  onJobApplicationMissing,
}: EditNoteModalProps) {
  const { mutateAsync } = useEditNote(note.id);
  const hasFlagFoundNoteMissing = useFlagFoundNoteMissingCheck();
  const [afterClose, setAfterClose] = useState<() => void>();
  const {
    form: {
      register,
      control,
      handleSubmit,
      formState: { errors, isSubmitting, isDirty },
    },
    showFailure,
  } = useNoteForm({
    defaultValues: { content: note.content, important: note.important },
  });

  function closeThen(followUp: () => void) {
    setAfterClose(() => followUp);
    // At once, so another Note's Edit works while this modal animates out.
    onClose();
  }

  async function editNote(request: NoteRequest) {
    // The API moves `updatedAt` on every save, even an unchanged one.
    if (!isDirty) {
      onClose();
      return;
    }
    // A request that throws, rather than answering, can be tried again.
    const result = await mutateAsync({ note, request }).catch(
      (): SaveNoteOutcome => ({ outcome: 'failed' }),
    );
    if (result.outcome === 'saved') {
      closeThen(() => notify.success('Note saved'));
      return;
    }
    if (result.outcome === 'noteNotFound') {
      closeThen(() => {
        if (!hasFlagFoundNoteMissing(note.id)) {
          notifyNoteMissing();
        }
      });
      return;
    }
    if (result.outcome === 'jobApplicationNotFound') {
      closeThen(onJobApplicationMissing);
      return;
    }
    showFailure(result);
  }

  return (
    <FormModal
      isOpen={isOpen}
      title="Edit note"
      onRequestClose={onClose}
      onClosed={afterClose}
      focusTargetWithoutOpener={focusTargetWithoutNote}
      onSubmit={handleSubmit(editNote)}
      submitLabel="Save changes"
      isSubmitting={isSubmitting}
      hasUnsavedChanges={isDirty}
      formError={errors.root?.message}
    >
      <NoteContentField
        control={control}
        label="Note"
        isLocked={isSubmitting}
      />
      <Checkbox
        {...register('important')}
        label="Important"
        disabled={isSubmitting}
      />
    </FormModal>
  );
}
