import { useMutation, useQueryClient } from '@tanstack/react-query';

import { apiClient } from '@/shared/api/client.ts';
import type { Problem } from '@/shared/api/problemErrors.ts';

import type { JobApplication } from '../domain/jobApplication.ts';
import type { JobApplicationRequest } from '../domain/jobApplicationForm.ts';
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

// `notFound`: deleted elsewhere already, or never the User's.
export type DeleteOutcome = 'deleted' | 'notFound' | 'unreachable' | 'failed';

// Only the lists are invalidated: the detail page is still on screen, and
// asking for its Job Application again would find it missing.
export function useDeleteJobApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteJobApplication,
    onSuccess: (outcome) => {
      if (outcome === 'deleted' || outcome === 'notFound') {
        void queryClient.invalidateQueries({
          queryKey: jobApplicationQueries.lists(),
        });
      }
    },
  });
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
