import { queryOptions } from '@tanstack/react-query';

import { apiClient } from '@/shared/api/client.ts';
import { createRequestFailure } from '@/shared/api/requestFailure.ts';

import { toStatusCode, type ListView } from '../domain/listSearch.ts';
import { toApiPage } from '../domain/toApiPage.ts';

// Fills complete rows of the 1-, 2- and 3-column card grid.
export const LIST_PAGE_SIZE = 12;

export const jobApplicationQueries = {
  all: () => ['jobApplications'] as const,
  // Every list view, without the detail queries.
  lists: () => [...jobApplicationQueries.all(), 'list'] as const,
  list: (view: ListView) =>
    queryOptions({
      queryKey: [...jobApplicationQueries.lists(), view] as const,
      queryFn: () => fetchJobApplicationPage(view),
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: [...jobApplicationQueries.all(), 'detail', id] as const,
      queryFn: () => fetchJobApplication(id),
    }),
};

async function fetchJobApplicationPage({
  statuses,
  sort,
  direction,
  page,
}: ListView) {
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .GET('/api/job-applications', {
      params: {
        query: {
          // One `status` per code: `status=INTERVIEW&status=OFFER`.
          status: statuses.map(toStatusCode),
          page: toApiPage(page),
          size: LIST_PAGE_SIZE,
          // One `field,dir` value: separate items would send
          // `sort=salary&sort=asc`, which the API rejects.
          sort: [`${sort},${direction}`],
        },
      },
    })
    .catch(() => undefined);
  if (answer === undefined) {
    throw createRequestFailure({
      reason: 'unreachable',
      description: 'The job applications request got no answer',
    });
  }
  const { data, response } = answer;
  if (response.status !== 200 || data === undefined) {
    throw createRequestFailure({
      reason: 'failed',
      description: `The job applications request failed with status ${response.status}`,
    });
  }
  return data;
}

async function fetchJobApplication(id: string) {
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .GET('/api/job-applications/{id}', { params: { path: { id } } })
    .catch(() => undefined);
  if (answer === undefined) {
    throw createRequestFailure({
      reason: 'unreachable',
      description: `The request for job application ${id} got no answer`,
    });
  }
  const { data, response } = answer;
  if (response.status === 404) {
    throw createRequestFailure({
      reason: 'notFound',
      description: `Job application ${id} was not found`,
    });
  }
  if (response.status !== 200 || data === undefined) {
    throw createRequestFailure({
      reason: 'failed',
      description: `The request for job application ${id} failed with status ${response.status}`,
    });
  }
  return data;
}
