import {
  useMutation,
  useQueryClient,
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
