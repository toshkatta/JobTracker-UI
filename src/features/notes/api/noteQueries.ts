import { queryOptions } from '@tanstack/react-query';

import { apiClient } from '@/shared/api/client.ts';
import { fetchData } from '@/shared/api/fetchData.ts';

export const noteQueries = {
  all: () => ['notes'] as const,
  list: (jobApplicationId: string) =>
    queryOptions({
      queryKey: [...noteQueries.all(), 'list', jobApplicationId] as const,
      queryFn: () => fetchNotes(jobApplicationId),
    }),
};

function fetchNotes(jobApplicationId: string) {
  return fetchData({
    request: apiClient.GET('/api/job-applications/{jobApplicationId}/notes', {
      params: { path: { jobApplicationId } },
    }),
    subject: `the notes of job application ${jobApplicationId}`,
  });
}
