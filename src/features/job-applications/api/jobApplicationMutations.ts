import {
  useMutation,
  useMutationState,
  useQueryClient,
  type Mutation,
  type QueryClient,
} from '@tanstack/react-query';

import { apiClient } from '@/shared/api/client.ts';
import type { Problem } from '@/shared/api/problemErrors.ts';

import type { JobApplication } from '../domain/jobApplication.ts';
import type { JobApplicationRequest } from '../domain/jobApplicationForm.ts';
import { leaveOutOfListPage, type ListPage } from '../domain/listPage.ts';
import { jobApplicationQueries } from './jobApplicationQueries.ts';

export type CreateOutcome =
  | { outcome: 'created'; jobApplication: JobApplication }
  | { outcome: 'rejected'; problem: Problem }
  | { outcome: 'unreachable' }
  | { outcome: 'failed' };

// Every list may now hold the new Job Application.
export function useCreateJobApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createJobApplication,
    onSuccess: ({ outcome }) => {
      if (outcome === 'created') {
        void queryClient.invalidateQueries({
          queryKey: jobApplicationQueries.lists(),
        });
      }
    },
  });
}

async function createJobApplication(
  request: JobApplicationRequest,
): Promise<CreateOutcome> {
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .POST('/api/job-applications', { body: request })
    .catch(() => undefined);
  if (answer === undefined) {
    return { outcome: 'unreachable' };
  }
  const { data, error, response } = answer;
  if (response.status === 201 && data !== undefined) {
    return { outcome: 'created', jobApplication: data };
  }
  if (response.status === 400 && error !== undefined) {
    return { outcome: 'rejected', problem: error };
  }
  return { outcome: 'failed' };
}

// `notFound`: deleted elsewhere while being edited, or never the User's.
export type EditOutcome =
  | { outcome: 'edited'; jobApplication: JobApplication }
  | { outcome: 'rejected'; problem: Problem }
  | { outcome: 'notFound' }
  | { outcome: 'unreachable' }
  | { outcome: 'failed' };

type EditRequest = { id: string; request: JobApplicationRequest };

// The detail page shows the API's answer at once; every list may now place or
// show the Job Application differently.
export function useEditJobApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: editJobApplication,
    onSuccess: (result) => {
      if (result.outcome === 'edited') {
        queryClient.setQueryData(
          jobApplicationQueries.detail(result.jobApplication.id).queryKey,
          result.jobApplication,
        );
      }
      if (result.outcome === 'edited' || result.outcome === 'notFound') {
        void queryClient.invalidateQueries({
          queryKey: jobApplicationQueries.lists(),
        });
      }
    },
  });
}

async function editJobApplication({
  id,
  request,
}: EditRequest): Promise<EditOutcome> {
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .PUT('/api/job-applications/{id}', {
      params: { path: { id } },
      body: request,
    })
    .catch(() => undefined);
  if (answer === undefined) {
    return { outcome: 'unreachable' };
  }
  const { data, error, response } = answer;
  if (response.status === 200 && data !== undefined) {
    return { outcome: 'edited', jobApplication: data };
  }
  if (response.status === 400 && error !== undefined) {
    return { outcome: 'rejected', problem: error };
  }
  if (response.status === 404) {
    return { outcome: 'notFound' };
  }
  return { outcome: 'failed' };
}

// `notFound`: deleted elsewhere already, or never the User's.
export type DeleteOutcome = 'deleted' | 'notFound' | 'unreachable' | 'failed';

const DELETE_MUTATION_KEY = [...jobApplicationQueries.all(), 'delete'] as const;

export function useDeleteJobApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: DELETE_MUTATION_KEY,
    mutationFn: deleteJobApplication,
    // The delete stays unanswered to the app until this has run, so the Job
    // Application stays hidden until it is off the lists.
    onSuccess: async (outcome, id) => {
      const lists = { queryKey: jobApplicationQueries.lists() };
      // An answer still on its way may hold the Job Application.
      await queryClient.cancelQueries(lists);
      if (isGoneAfterDelete(outcome)) {
        queryClient.setQueriesData<ListPage>(
          lists,
          (listPage) => listPage && leaveOutOfListPage({ listPage, ids: [id] }),
        );
      }
      // After a failure too: only the answer may have been lost.
      void queryClient.invalidateQueries(lists);
    },
  });
}

export function isGoneAfterDelete(outcome: DeleteOutcome) {
  return outcome === 'deleted' || outcome === 'notFound';
}

// Those whose delete is unanswered: hidden rather than taken off the lists, so
// a reload can't bring one back and a failure needs no undo.
export function useIdsOfJobApplicationsBeingDeleted() {
  return useMutationState<
    string | undefined,
    Mutation<DeleteOutcome, Error, string>
  >({
    filters: { mutationKey: DELETE_MUTATION_KEY, status: 'pending' },
    select: ({ state }) => state.variables,
  });
}

export function isJobApplicationBeingDeleted({
  queryClient,
  id,
}: {
  queryClient: QueryClient;
  id: string;
}) {
  return (
    queryClient.isMutating({
      mutationKey: DELETE_MUTATION_KEY,
      predicate: ({ state }) => state.variables === id,
    }) > 0
  );
}

async function deleteJobApplication(id: string): Promise<DeleteOutcome> {
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .DELETE('/api/job-applications/{id}', { params: { path: { id } } })
    .catch(() => undefined);
  if (answer === undefined) {
    return 'unreachable';
  }
  if (answer.response.status === 204) {
    return 'deleted';
  }
  if (answer.response.status === 404) {
    return 'notFound';
  }
  return 'failed';
}

// For a change outside this feature that the lists show, such as a Note's flag.
export function useReloadJobApplicationLists() {
  const queryClient = useQueryClient();

  return async function reloadJobApplicationLists() {
    const lists = { queryKey: jobApplicationQueries.lists() };
    // Without this, a list on its first load isn't asked for again, and shows an
    // answer from before the change.
    await queryClient.cancelQueries(lists);
    await queryClient.invalidateQueries(lists);
  };
}
