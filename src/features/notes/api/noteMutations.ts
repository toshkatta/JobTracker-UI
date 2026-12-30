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

type ChangeNoteOptions = {
  // Called after a failure too, as the change may be saved and only its answer
  // lost. Also called when the User has left the page.
  onSettled: () => void;
};

export function useAddNote({ onSettled }: ChangeNoteOptions) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addNote,
    onSettled,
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
  shouldReload = false,
}: NotesOfJobApplication & {
  update: (notes: Note[]) => Note[];
  shouldReload?: boolean;
}) {
  const { queryKey } = noteQueries.list(jobApplicationId);
  const isListBeingFetched = queryClient.isFetching({ queryKey }) > 0;
  // A refetch asked before the change was saved would undo it on arrival.
  await queryClient.cancelQueries({ queryKey });
  queryClient.setQueryData(queryKey, (notes) => notes && update(notes));
  // The cancelled refetch may have been bringing changes made elsewhere.
  if (shouldReload || isListBeingFetched) {
    reloadNotes({ queryClient, jobApplicationId });
  }
}

type NotesOfJobApplication = {
  queryClient: QueryClient;
  jobApplicationId: string;
};

// Shows what else changed. If the Job Application is gone, this request gets a
// 404, and its page, if still open, goes to the list.
function reloadNotes({ queryClient, jobApplicationId }: NotesOfJobApplication) {
  const { queryKey } = noteQueries.list(jobApplicationId);
  void queryClient.invalidateQueries({ queryKey });
}

// `noteNotFound` and `jobApplicationNotFound`: as when deleting a Note.
export type SaveNoteOutcome =
  | { outcome: 'saved'; note: Note }
  | { outcome: 'rejected'; problem: Problem }
  | { outcome: 'noteNotFound' }
  | { outcome: 'jobApplicationNotFound' }
  | { outcome: 'unreachable' }
  | { outcome: 'failed' };

type FlagNoteRequest = { note: Note; isImportant: boolean };

const FLAG_NOTE_MUTATION_KEY = [...noteQueries.all(), 'flag'] as const;

type ChangeOneNoteOptions = ChangeNoteOptions & { noteId: string };

export function useFlagNote({ noteId, onSettled }: ChangeOneNoteOptions) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [...FLAG_NOTE_MUTATION_KEY, noteId],
    mutationFn: flagNote,
    scope: getSaveScope(noteId),
    onSettled,
    // Awaited while the new flag still shows, so the old one never flashes.
    onSuccess: async (result, { note }) => {
      await updateNotesAfterSave({ queryClient, note, result });
      if (result.outcome === 'jobApplicationNotFound') {
        reloadNotes({ queryClient, jobApplicationId: note.jobApplicationId });
      }
    },
  });
}

// One Note's saves run in turn, so a flag's late answer can't undo an edit.
function getSaveScope(noteId: string) {
  return { id: `save note ${noteId}` };
}

// For an edit that finds the Note gone after its flag has said so. Asks at the
// moment of the call, as the last render can be too old to know.
export function useFlagFoundNoteMissingCheck() {
  const mutationCache = useQueryClient().getMutationCache();

  return function hasFlagFoundNoteMissing(noteId: string) {
    return mutationCache
      .findAll({ mutationKey: [...FLAG_NOTE_MUTATION_KEY, noteId] })
      .some(
        ({ state: { data } }) =>
          typeof data === 'object' &&
          data !== null &&
          'outcome' in data &&
          data.outcome === 'noteNotFound',
      );
  };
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
    Mutation<SaveNoteOutcome, Error, FlagNoteRequest>
  >({
    filters: { mutationKey: FLAG_NOTE_MUTATION_KEY, status: 'pending' },
    select: ({ state: { variables } }) =>
      variables && {
        noteId: variables.note.id,
        isImportant: variables.isImportant,
      },
  });
}

function flagNote({ note, isImportant }: FlagNoteRequest) {
  return saveNote({
    note,
    request: { content: note.content, important: isImportant },
  });
}

type SaveNoteRequest = { note: Note; request: NoteRequest };

async function saveNote({
  note: { jobApplicationId, id },
  request,
}: SaveNoteRequest): Promise<SaveNoteOutcome> {
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .PUT('/api/job-applications/{jobApplicationId}/notes/{noteId}', {
      params: { path: { jobApplicationId, noteId: id } },
      body: request,
    })
    .catch(() => undefined);
  if (answer === undefined) {
    return { outcome: 'unreachable' };
  }
  const { data, error, response } = answer;
  if (response.status === 200 && data !== undefined) {
    return { outcome: 'saved', note: data };
  }
  if (response.status === 400 && error !== undefined) {
    return { outcome: 'rejected', problem: error };
  }
  if (response.status === 404) {
    return { outcome: getNotFoundOutcome(error) };
  }
  return { outcome: 'failed' };
}

async function updateNotesAfterSave({
  queryClient,
  note,
  result,
}: NoteChange & { result: SaveNoteOutcome }) {
  const cacheUpdates = {
    saved: replaceNote,
    noteNotFound: (change) => removeNote({ ...change, shouldReload: true }),
    // The caller has the page leave, each at its own moment.
    jobApplicationNotFound: () => {},
    rejected: () => {},
    unreachable: () => {},
    failed: () => {},
  } satisfies Record<
    SaveNoteOutcome['outcome'],
    (change: NoteChange) => Promise<void> | void
  >;
  await cacheUpdates[result.outcome]({
    queryClient,
    note: result.outcome === 'saved' ? result.note : note,
  });
}

function replaceNote({ queryClient, note }: NoteChange) {
  return updateSavedNotes({
    queryClient,
    jobApplicationId: note.jobApplicationId,
    update: (notes) =>
      notes.map((saved) => (saved.id === note.id ? note : saved)),
  });
}

export function useEditNote({ noteId, onSettled }: ChangeOneNoteOptions) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveNote,
    scope: getSaveScope(noteId),
    onSettled,
    onSuccess: (result, { note }) =>
      updateNotesAfterSave({ queryClient, note, result }),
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

export function useDeleteNote({ noteId, onSettled }: ChangeOneNoteOptions) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [...DELETE_NOTE_MUTATION_KEY, noteId],
    mutationFn: deleteNote,
    onSettled,
    // Awaited while the Note is still hidden, so it never shows in between.
    onSuccess: async (outcome, note) => {
      if (outcome === 'unreachable' || outcome === 'failed') {
        return;
      }
      await removeNote({
        queryClient,
        note,
        shouldReload: outcome !== 'deleted',
      });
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

function removeNote({
  queryClient,
  note,
  shouldReload,
}: NoteChange & { shouldReload: boolean }) {
  return updateSavedNotes({
    queryClient,
    jobApplicationId: note.jobApplicationId,
    update: (notes) => notes.filter(({ id }) => id !== note.id),
    shouldReload,
  });
}
