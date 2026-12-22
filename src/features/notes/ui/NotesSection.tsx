import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import {
  getLoadFailureReason,
  isNotFoundFailure,
} from '@/shared/api/requestFailure.ts';
import { useShownLoadError } from '@/shared/api/useShownLoadError.ts';
import { RequestLoadError } from '@/shared/ui/RequestLoadError.tsx';
import { Section } from '@/shared/ui/Section.tsx';
import { SectionLoading } from '@/shared/ui/SectionLoading.tsx';

import { useIdsOfNotesBeingDeleted } from '../api/noteMutations.ts';
import { noteQueries } from '../api/noteQueries.ts';
import type { Note } from '../domain/note.ts';
import { DeleteNoteConfirmation } from './DeleteNoteConfirmation.tsx';
import { NoNotes } from './NoNotes.tsx';
import { NoteComposer } from './NoteComposer.tsx';
import { NoteList } from './NoteList.tsx';

type NotesSectionProps = {
  jobApplicationId: string;
  // Saving a new Note found the Job Application gone; the page itself watches
  // the list request for that.
  onJobApplicationMissing: () => void;
};

export function NotesSection({
  jobApplicationId,
  onJobApplicationMissing,
}: NotesSectionProps) {
  const {
    data: savedNotes,
    error,
    isFetching,
    refetch,
  } = useQuery(noteQueries.list(jobApplicationId));
  const idsBeingDeleted = useIdsOfNotesBeingDeleted();
  const notes = savedNotes?.filter(({ id }) => !idsBeingDeleted.includes(id));
  const { shownError, keepErrorWhileRetrying } = useShownLoadError({
    error,
    isFetching,
  });
  // Kept while the confirmation closes, as it still shows the Note's text.
  const [noteToDelete, setNoteToDelete] = useState<Note>();
  const [isAskingToDelete, setIsAskingToDelete] = useState(false);
  // The detail page leaves when the Job Application is missing: no retry.
  const loadError = isNotFoundFailure(error) ? undefined : shownError;

  function retryNotes() {
    keepErrorWhileRetrying();
    void refetch();
  }

  function askToDelete(note: Note) {
    setNoteToDelete(note);
    setIsAskingToDelete(true);
  }

  return (
    <Section title={notes === undefined ? 'Notes' : `Notes (${notes.length})`}>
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
      {notes?.length === 0 && <NoNotes />}
      {notes !== undefined && notes.length > 0 && (
        <NoteList notes={notes} onDelete={askToDelete} />
      )}
      {notes !== undefined && (
        <NoteComposer
          jobApplicationId={jobApplicationId}
          onJobApplicationMissing={onJobApplicationMissing}
        />
      )}
      {/* Outlives the Note's own card, so it can animate out. */}
      {noteToDelete !== undefined && (
        <DeleteNoteConfirmation
          note={noteToDelete}
          isOpen={isAskingToDelete}
          onClose={() => setIsAskingToDelete(false)}
        />
      )}
    </Section>
  );
}
