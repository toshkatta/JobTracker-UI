import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import {
  getLoadFailureReason,
  isNotFoundFailure,
} from '@/shared/api/requestFailure.ts';
import { useShownLoadError } from '@/shared/api/useShownLoadError.ts';
import { Button } from '@/shared/ui/Button.tsx';
import { Plus } from '@/shared/ui/icons.ts';
import { RequestLoadError } from '@/shared/ui/RequestLoadError.tsx';
import { Section } from '@/shared/ui/Section.tsx';
import { SectionLoading } from '@/shared/ui/SectionLoading.tsx';
import { goToWritingBox } from '@/shared/ui/writingBox.ts';

import {
  useFlagsBeingSaved,
  useIdsOfNotesBeingDeleted,
} from '../api/noteMutations.ts';
import { noteQueries } from '../api/noteQueries.ts';
import type { Note } from '../domain/note.ts';
import { getShownNotes } from '../domain/shownNotes.ts';
import { DeleteNoteConfirmation } from './DeleteNoteConfirmation.tsx';
import { EditNoteModal } from './EditNoteModal.tsx';
import { NoteComposer } from './NoteComposer.tsx';
import { NoteList } from './NoteList.tsx';

type NotesSectionProps = {
  jobApplicationId: string;
  // Saving a Note, new or edited, found the Job Application gone; the page
  // itself watches the list request for that.
  onJobApplicationMissing: () => void;
  // Called after every request to change a Note, failed ones included.
  onNoteChangeSettled: () => void;
};

export function NotesSection({
  jobApplicationId,
  onJobApplicationMissing,
  onNoteChangeSettled,
}: NotesSectionProps) {
  const {
    data: savedNotes,
    error,
    isFetching,
    refetch,
  } = useQuery(noteQueries.list(jobApplicationId));
  const idsBeingDeleted = useIdsOfNotesBeingDeleted();
  const flagsBeingSaved = useFlagsBeingSaved();
  const notes =
    savedNotes &&
    getShownNotes({ savedNotes, idsBeingDeleted, flagsBeingSaved });
  const { shownError, keepErrorWhileRetrying } = useShownLoadError({
    loadKey: jobApplicationId,
    error,
    isFetching,
  });
  const headingRef = useRef<HTMLHeadingElement>(null);
  const newNoteBoxRef = useRef<HTMLDivElement>(null);
  // Kept while the modal closes, as the form still shows it.
  const [noteToEdit, setNoteToEdit] = useState<Note>();
  const [isEditing, setIsEditing] = useState(false);
  // Kept while the confirmation closes, as it still shows the Note's text.
  const [noteToDelete, setNoteToDelete] = useState<Note>();
  const [isAskingToDelete, setIsAskingToDelete] = useState(false);
  // The detail page leaves when the Job Application is missing: no retry.
  const loadError = isNotFoundFailure(error) ? undefined : shownError;

  function retryNotes() {
    keepErrorWhileRetrying();
    void refetch();
  }

  function goToNewNoteBox() {
    if (newNoteBoxRef.current !== null) {
      goToWritingBox(newNoteBoxRef.current);
    }
  }

  function openEditModal(note: Note) {
    setNoteToEdit(note);
    setIsEditing(true);
  }

  function askToDelete(note: Note) {
    setNoteToDelete(note);
    setIsAskingToDelete(true);
  }

  return (
    <Section
      title={notes === undefined ? 'Notes' : `Notes (${notes.length})`}
      headingRef={headingRef}
      action={
        // Without any Note, the box is right there.
        notes !== undefined &&
        notes.length > 0 && (
          <Button icon={Plus} onClick={goToNewNoteBox}>
            New note
          </Button>
        )
      }
    >
      {notes === undefined && loadError === undefined && (
        <SectionLoading label="Loading the notes" />
      )}
      {notes === undefined && loadError !== undefined && (
        <RequestLoadError
          reason={getLoadFailureReason(loadError)}
          failedMessage="Couldn't load the notes."
          onRetry={retryNotes}
          isRetrying={isFetching}
        />
      )}
      {notes !== undefined && (
        <NoteList
          notes={notes}
          onEdit={openEditModal}
          onDelete={askToDelete}
          onNoteChangeSettled={onNoteChangeSettled}
        />
      )}
      {notes !== undefined && (
        <NoteComposer
          jobApplicationId={jobApplicationId}
          boxRef={newNoteBoxRef}
          onJobApplicationMissing={onJobApplicationMissing}
          onNoteChangeSettled={onNoteChangeSettled}
        />
      )}
      {/* Both outlive the Note's own card, so they can animate out. */}
      {noteToEdit !== undefined && (
        <EditNoteModal
          isOpen={isEditing}
          note={noteToEdit}
          onClose={() => setIsEditing(false)}
          focusTargetWithoutNote={headingRef}
          onJobApplicationMissing={onJobApplicationMissing}
          onNoteChangeSettled={onNoteChangeSettled}
        />
      )}
      {noteToDelete !== undefined && (
        <DeleteNoteConfirmation
          note={noteToDelete}
          isOpen={isAskingToDelete}
          onClose={() => setIsAskingToDelete(false)}
          focusTargetWithoutNote={headingRef}
          onNoteChangeSettled={onNoteChangeSettled}
        />
      )}
    </Section>
  );
}
