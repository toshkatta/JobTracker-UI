import {
  useMutation,
  useMutationState,
  useQueryClient,
  type Mutation,
  type QueryClient,
} from '@tanstack/react-query';

import { apiClient } from '@/shared/api/client.ts';
import type { Problem } from '@/shared/api/problemErrors.ts';

import type { Note } from '../domain/note.ts';
import type { NoteRequest } from '../domain/noteForm.ts';
import { noteQueries } from './noteQueries.ts';

// `jobApplicationNotFound`: deleted elsewhere, or never the User's.
export type AddNoteOutcome =
  | { outcome: 'added'; note: Note }
  | { outcome: 'rejected'; problem: Problem }
  | { outcome: 'jobApplicationNotFound' }
  | { outcome: 'unreachable' }
  | { outcome: 'failed' };

type AddNoteRequest = { jobApplicationId: string; request: NoteRequest };

export function useAddNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addNote,
    onSuccess: async (result) => {
      if (result.outcome === 'added') {
        await appendNote({ queryClient, note: result.note });
      }
    },
  });
}

async function addNote({
  jobApplicationId,
  request,
}: AddNoteRequest): Promise<AddNoteOutcome> {
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .POST('/api/job-applications/{jobApplicationId}/notes', {
      params: { path: { jobApplicationId } },
      body: request,
    })
    .catch(() => undefined);
  if (answer === undefined) {
    return { outcome: 'unreachable' };
  }
  const { data, error, response } = answer;
  if (response.status === 201 && data !== undefined) {
    return { outcome: 'added', note: data };
  }
  if (response.status === 400 && error !== undefined) {
    return { outcome: 'rejected', problem: error };
  }
  // The only 404 here: there is no Note yet that could be missing.
  if (response.status === 404) {
    return { outcome: 'jobApplicationNotFound' };
  }
  return { outcome: 'failed' };
}

async function appendNote({
  queryClient,
  note,
}: {
  queryClient: QueryClient;
  note: Note;
}) {
  const { queryKey } = noteQueries.list(note.jobApplicationId);
  // A refetch asked before the Note was saved would drop it on arrival.
  await queryClient.cancelQueries({ queryKey });
  // One asked after may have brought it already.
  queryClient.setQueryData(queryKey, (notes) =>
    notes === undefined
      ? undefined
      : [...notes.filter(({ id }) => id !== note.id), note],
  );
}

// `noteNotFound`: deleted elsewhere already. `jobApplicationNotFound`: the
// whole Job Application was.
export type DeleteNoteOutcome =
  | 'deleted'
  | 'noteNotFound'
  | 'jobApplicationNotFound'
  | 'unreachable'
  | 'failed';

const DELETE_NOTE_MUTATION_KEY = [...noteQueries.all(), 'delete'] as const;

export function useDeleteNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: DELETE_NOTE_MUTATION_KEY,
    mutationFn: deleteNote,
    // Awaited while the Note is still hidden, so it never shows in between.
    onSuccess: async (outcome, note) => {
      if (outcome === 'unreachable' || outcome === 'failed') {
        return;
      }
      await removeNote({ queryClient, note });
      // The reload shows what else changed. When the Job Application is gone it
      // gets a 404 too, which sends its page, if still on screen, to the list.
      if (outcome !== 'deleted') {
        void queryClient.invalidateQueries({
          queryKey: noteQueries.list(note.jobApplicationId).queryKey,
        });
      }
    },
  });
}

// The Notes whose delete is unanswered, from any page: hidden rather than taken
// off the list, so a reload can't bring one back and a failure needs no undo.
export function useIdsOfNotesBeingDeleted() {
  return useMutationState<
    string | undefined,
    Mutation<DeleteNoteOutcome, Error, Note>
  >({
    filters: { mutationKey: DELETE_NOTE_MUTATION_KEY, status: 'pending' },
    select: ({ state }) => state.variables?.id,
  });
}

async function deleteNote({
  jobApplicationId,
  id,
}: Note): Promise<DeleteNoteOutcome> {
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .DELETE('/api/job-applications/{jobApplicationId}/notes/{noteId}', {
      params: { path: { jobApplicationId, noteId: id } },
    })
    .catch(() => undefined);
  if (answer === undefined) {
    return 'unreachable';
  }
  if (answer.response.status === 204) {
    return 'deleted';
  }
  if (answer.response.status === 404) {
    return getNotFoundOutcome(answer.error);
  }
  return 'failed';
}

const NOTE_NOT_FOUND_TITLE = 'Note not found';
const JOB_APPLICATION_NOT_FOUND_TITLE = 'Job application not found';

// Requests about one Note answer 404 for a missing Note and for a missing Job
// Application, told apart only by title.
function getNotFoundOutcome(problem: Problem | undefined) {
  if (problem?.title === NOTE_NOT_FOUND_TITLE) {
    return 'noteNotFound';
  }
  return problem?.title === JOB_APPLICATION_NOT_FOUND_TITLE
    ? 'jobApplicationNotFound'
    : 'failed';
}

async function removeNote({
  queryClient,
  note,
}: {
  queryClient: QueryClient;
  note: Note;
}) {
  const { queryKey } = noteQueries.list(note.jobApplicationId);
  // A refetch asked before the Note was deleted would bring it back.
  await queryClient.cancelQueries({ queryKey });
  queryClient.setQueryData(queryKey, (notes) =>
    notes?.filter(({ id }) => id !== note.id),
  );
}
