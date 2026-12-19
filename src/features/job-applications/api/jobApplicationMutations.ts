import { useMutation, useQueryClient } from '@tanstack/react-query';

import { apiClient } from '@/shared/api/client.ts';

import { jobApplicationQueries } from './jobApplicationQueries.ts';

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
