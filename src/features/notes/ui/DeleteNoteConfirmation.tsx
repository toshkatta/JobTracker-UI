import type { RefObject } from 'react';

import { watchForSessionEnd } from '@/features/auth/index.ts';
import { Confirmation } from '@/shared/ui/Confirmation.tsx';
import { notify } from '@/shared/ui/notify.ts';

import { useDeleteNote, type DeleteNoteOutcome } from '../api/noteMutations.ts';
import type { Note } from '../domain/note.ts';
import { getNoteExcerpt } from '../domain/noteExcerpt.ts';
import { notifyNoteMissing } from './notifyNoteMissing.ts';

type DeleteNoteConfirmationProps = {
  note: Note;
  isOpen: boolean;
  onClose: () => void;
  // Gets focus after closing if the Note was deleted: the button that opened
  // this went with it.
  focusTargetWithoutNote: RefObject<HTMLElement | null>;
  onNoteChangeSettled: () => void;
};

export function DeleteNoteConfirmation({
  note,
  isOpen,
  onClose,
  focusTargetWithoutNote,
  onNoteChangeSettled,
}: DeleteNoteConfirmationProps) {
  const { mutateAsync } = useDeleteNote({
    noteId: note.id,
    onSettled: onNoteChangeSettled,
  });

  const followUps = {
    deleted: () => notify.success('Note deleted'),
    noteNotFound: notifyNoteMissing,
    // Its page leaves once the reloaded Notes aren't found either.
    jobApplicationNotFound: () => {},
    unreachable: () =>
      notify.error("Couldn't delete the note. Check your connection."),
    failed: () => notify.error("Couldn't delete the note. Try again."),
  } satisfies Record<DeleteNoteOutcome, () => void>;

  // Goes on when the User leaves the page, so they can still hear of a failure.
  async function deleteNote() {
    const hasSessionEnded = watchForSessionEnd();
    const outcome = await mutateAsync(note).catch(
      (): DeleteNoteOutcome => 'failed',
    );
    if (!(await hasSessionEnded())) {
      followUps[outcome]();
    }
  }

  return (
    <Confirmation
      isOpen={isOpen}
      title="Delete this note?"
      message={`“${getNoteExcerpt(note.content)}” will be deleted. This can't be undone.`}
      cancelLabel="Cancel"
      confirmLabel="Delete"
      onConfirm={() => void deleteNote()}
      onClose={onClose}
      focusTargetWithoutOpener={focusTargetWithoutNote}
    />
  );
}
