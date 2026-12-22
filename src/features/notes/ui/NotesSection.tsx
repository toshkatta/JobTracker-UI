import { useQuery } from '@tanstack/react-query';

import {
  getLoadFailureReason,
  isNotFoundFailure,
} from '@/shared/api/requestFailure.ts';
import { useShownLoadError } from '@/shared/api/useShownLoadError.ts';
import { RequestLoadError } from '@/shared/ui/RequestLoadError.tsx';
import { Section } from '@/shared/ui/Section.tsx';
import { SectionLoading } from '@/shared/ui/SectionLoading.tsx';

import { noteQueries } from '../api/noteQueries.ts';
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
    data: notes,
    error,
    isFetching,
    refetch,
  } = useQuery(noteQueries.list(jobApplicationId));
  const { shownError, keepErrorWhileRetrying } = useShownLoadError({
    error,
    isFetching,
  });
  // The detail page leaves when the Job Application is missing: no retry.
  const loadError = isNotFoundFailure(error) ? undefined : shownError;

  function retryNotes() {
    keepErrorWhileRetrying();
    void refetch();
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
      {notes !== undefined && notes.length > 0 && <NoteList notes={notes} />}
      {notes !== undefined && (
        <NoteComposer
          jobApplicationId={jobApplicationId}
          onJobApplicationMissing={onJobApplicationMissing}
        />
      )}
    </Section>
  );
}
