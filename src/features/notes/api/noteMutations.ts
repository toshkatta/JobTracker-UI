import {
  useIsMutating,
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
import type { NoteFlag } from '../domain/shownNotes.ts';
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

type NoteChange = { queryClient: QueryClient; note: Note };

function appendNote({ queryClient, note }: NoteChange) {
  return updateSavedNotes({
    queryClient,
    jobApplicationId: note.jobApplicationId,
    // A refetch asked after the Note was saved may have brought it already.
    update: (notes) => [...notes.filter(({ id }) => id !== note.id), note],
  });
}

async function updateSavedNotes({
  queryClient,
  jobApplicationId,
  update,
}: {
  queryClient: QueryClient;
  jobApplicationId: string;
  update: (notes: Note[]) => Note[];
}) {
  const { queryKey } = noteQueries.list(jobApplicationId);
  // A refetch asked before the change was saved would undo it on arrival.
  await queryClient.cancelQueries({ queryKey });
  queryClient.setQueryData(queryKey, (notes) => notes && update(notes));
}

// `noteNotFound` and `jobApplicationNotFound`: as when deleting a Note.
export type FlagNoteOutcome =
  | { outcome: 'flagged'; note: Note }
  | { outcome: 'noteNotFound' }
  | { outcome: 'jobApplicationNotFound' }
  | { outcome: 'unreachable' }
  | { outcome: 'failed' };

type FlagNoteRequest = { note: Note; isImportant: boolean };

const FLAG_NOTE_MUTATION_KEY = [...noteQueries.all(), 'flag'] as const;

export function useFlagNote(noteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [...FLAG_NOTE_MUTATION_KEY, noteId],
    mutationFn: flagNote,
    // Awaited while the new flag still shows, so the old one never flashes.
    onSuccess: async (result, { note }) => {
      const cacheUpdates = {
        flagged: replaceNote,
        noteNotFound: async (change) => {
          await removeNote(change);
          reloadNotes(change);
        },
        jobApplicationNotFound: reloadNotes,
        unreachable: () => {},
        failed: () => {},
      } satisfies Record<
        FlagNoteOutcome['outcome'],
        (change: NoteChange) => Promise<void> | void
      >;
      await cacheUpdates[result.outcome]({
        queryClient,
        note: result.outcome === 'flagged' ? result.note : note,
      });
    },
  });
}

// Also true when the User left the page and came back before the answer.
export function useIsFlagBeingSaved(noteId: string) {
  return (
    useIsMutating({ mutationKey: [...FLAG_NOTE_MUTATION_KEY, noteId] }) > 0
  );
}

// The flags whose request is unanswered, from any page: shown over the list
// rather than written to it, so a reload can't bring an old one back.
export function useFlagsBeingSaved() {
  return useMutationState<
    NoteFlag | undefined,
    Mutation<FlagNoteOutcome, Error, FlagNoteRequest>
  >({
    filters: { mutationKey: FLAG_NOTE_MUTATION_KEY, status: 'pending' },
    select: ({ state: { variables } }) =>
      variables && {
        noteId: variables.note.id,
        isImportant: variables.isImportant,
      },
  });
}

async function flagNote({
  note: { jobApplicationId, id, content },
  isImportant,
}: FlagNoteRequest): Promise<FlagNoteOutcome> {
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .PUT('/api/job-applications/{jobApplicationId}/notes/{noteId}', {
      params: { path: { jobApplicationId, noteId: id } },
      body: { content, important: isImportant },
    })
    .catch(() => undefined);
  if (answer === undefined) {
    return { outcome: 'unreachable' };
  }
  const { data, error, response } = answer;
  if (response.status === 200 && data !== undefined) {
    return { outcome: 'flagged', note: data };
  }
  if (response.status === 404) {
    return { outcome: getNotFoundOutcome(error) };
  }
  return { outcome: 'failed' };
}

function replaceNote({ queryClient, note }: NoteChange) {
  return updateSavedNotes({
    queryClient,
    jobApplicationId: note.jobApplicationId,
    update: (notes) =>
      notes.map((saved) => (saved.id === note.id ? note : saved)),
  });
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

export function useDeleteNote(noteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [...DELETE_NOTE_MUTATION_KEY, noteId],
    mutationFn: deleteNote,
    // Awaited while the Note is still hidden, so it never shows in between.
    onSuccess: async (outcome, note) => {
      if (outcome === 'unreachable' || outcome === 'failed') {
        return;
      }
      await removeNote({ queryClient, note });
      if (outcome !== 'deleted') {
        reloadNotes({ queryClient, note });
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

// Asks at the moment of the call: by the time a request is answered, the last
// render can be too old to know. False once a delete has failed.
export function useDeletedNoteCheck() {
  const mutationCache = useQueryClient().getMutationCache();

  return function isDeletedOrBeingDeleted(noteId: string) {
    return mutationCache
      .findAll({ mutationKey: [...DELETE_NOTE_MUTATION_KEY, noteId] })
      .some(
        ({ state: { status, data } }) =>
          status !== 'error' && data !== 'unreachable' && data !== 'failed',
      );
  };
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

function removeNote({ queryClient, note }: NoteChange) {
  return updateSavedNotes({
    queryClient,
    jobApplicationId: note.jobApplicationId,
    update: (notes) => notes.filter(({ id }) => id !== note.id),
  });
}

// Shows what else changed. When the Job Application is gone it gets a 404 too,
// which sends its page, if still on screen, to the list.
function reloadNotes({ queryClient, note }: NoteChange) {
  const { queryKey } = noteQueries.list(note.jobApplicationId);
  void queryClient.invalidateQueries({ queryKey });
}
