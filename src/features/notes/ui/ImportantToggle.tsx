import { watchForSessionEnd } from '@/features/auth/index.ts';
import { Button } from '@/shared/ui/Button.tsx';
import { Flag, FlagOff } from '@/shared/ui/icons.ts';
import { notify } from '@/shared/ui/notify.ts';

import {
  useDeletedNoteCheck,
  useFlagNote,
  useIsFlagBeingSaved,
  type SaveNoteOutcome,
} from '../api/noteMutations.ts';
import type { Note } from '../domain/note.ts';
import { notifyNoteMissing } from './notifyNoteMissing.ts';

type ImportantToggleProps = {
  note: Note;
  onNoteChangeSettled: () => void;
};

const FAILED_MESSAGE = "Couldn't update the note. Try again.";

const followUps = {
  // The toggle has changed already, which says enough.
  saved: () => {},
  rejected: () => notify.error(FAILED_MESSAGE),
  noteNotFound: notifyNoteMissing,
  // Its page leaves once the reloaded Notes aren't found either.
  jobApplicationNotFound: () => {},
  unreachable: () =>
    notify.error("Couldn't update the note. Check your connection."),
  failed: () => notify.error(FAILED_MESSAGE),
} satisfies Record<SaveNoteOutcome['outcome'], () => void>;

export function ImportantToggle({
  note,
  onNoteChangeSettled,
}: ImportantToggleProps) {
  const { id, important } = note;
  const { mutateAsync } = useFlagNote({
    noteId: id,
    onSettled: onNoteChangeSettled,
  });
  const isFlagBeingSaved = useIsFlagBeingSaved(id);
  const isDeletedOrBeingDeleted = useDeletedNoteCheck();

  // Goes on when the User leaves the page, so they can still hear of a failure.
  async function toggleImportant() {
    const hasSessionEnded = watchForSessionEnd();
    const { outcome } = await mutateAsync({
      note,
      isImportant: !important,
    }).catch((): SaveNoteOutcome => ({ outcome: 'failed' }));
    // The delete has its own message, which is the one that matters. Asked on
    // both sides of the wait, as a delete can start or be answered during it.
    const wasDeleteReporting = isDeletedOrBeingDeleted(id);
    if (await hasSessionEnded()) {
      return;
    }
    if (!wasDeleteReporting && !isDeletedOrBeingDeleted(id)) {
      followUps[outcome]();
    }
  }

  return (
    <Button
      icon={important ? FlagOff : Flag}
      iconTone={important ? undefined : 'accent'}
      iconName={important ? 'unmark' : 'mark'}
      label={important ? 'Unmark as important' : 'Mark as important'}
      isLoading={isFlagBeingSaved}
      onClick={() => void toggleImportant()}
    />
  );
}
