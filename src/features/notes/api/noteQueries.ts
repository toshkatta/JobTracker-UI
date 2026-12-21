import { queryOptions } from '@tanstack/react-query';

import { apiClient } from '@/shared/api/client.ts';
import { createRequestFailure } from '@/shared/api/requestFailure.ts';

export const noteQueries = {
  all: () => ['notes'] as const,
  list: (jobApplicationId: string) =>
    queryOptions({
      queryKey: [...noteQueries.all(), 'list', jobApplicationId] as const,
      queryFn: () => fetchNotes(jobApplicationId),
    }),
};

async function fetchNotes(jobApplicationId: string) {
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .GET('/api/job-applications/{jobApplicationId}/notes', {
      params: { path: { jobApplicationId } },
    })
    .catch(() => undefined);
  if (answer === undefined) {
    throw createRequestFailure({
      reason: 'unreachable',
      description: `The request for the notes of job application ${jobApplicationId} got no answer`,
    });
  }
  const { data, response } = answer;
  if (response.status === 404) {
    throw createRequestFailure({
      reason: 'notFound',
      description: `Job application ${jobApplicationId} was not found for its notes`,
    });
  }
  if (response.status !== 200 || data === undefined) {
    throw createRequestFailure({
      reason: 'failed',
      description: `The request for the notes of job application ${jobApplicationId} failed with status ${response.status}`,
    });
  }
  return data;
}
