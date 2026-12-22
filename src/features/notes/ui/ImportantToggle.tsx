import { Button } from '@/shared/ui/Button.tsx';
import { Flag, FlagOff } from '@/shared/ui/icons.ts';
import { CANT_REACH_SERVER } from '@/shared/ui/messages.ts';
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
};

const FAILED_MESSAGE = "Couldn't update the note. Try again.";

const followUps = {
  // The toggle has changed already, which says enough.
  saved: () => {},
  rejected: () => notify.error(FAILED_MESSAGE),
  noteNotFound: notifyNoteMissing,
  // Its page leaves once the reloaded Notes aren't found either.
  jobApplicationNotFound: () => {},
  unreachable: () => notify.error(CANT_REACH_SERVER),
  failed: () => notify.error(FAILED_MESSAGE),
} satisfies Record<SaveNoteOutcome['outcome'], () => void>;

export function ImportantToggle({ note }: ImportantToggleProps) {
  const { id, important } = note;
  const { mutateAsync } = useFlagNote(id);
  const isFlagBeingSaved = useIsFlagBeingSaved(id);
  const isDeletedOrBeingDeleted = useDeletedNoteCheck();

  // Goes on when the User leaves the page, so they still hear of a failure.
  async function toggleImportant() {
    const { outcome } = await mutateAsync({
      note,
      isImportant: !important,
    }).catch((): SaveNoteOutcome => ({ outcome: 'failed' }));
    // The delete has its own message, which is the one that matters.
    if (!isDeletedOrBeingDeleted(id)) {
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
