import { queryOptions } from '@tanstack/react-query';

import { apiClient } from '@/shared/api/client.ts';
import { createRequestFailure } from '@/shared/api/requestFailure.ts';

import { toApiPage } from '../domain/toApiPage.ts';

// Fills complete rows of the 1-, 2- and 3-column card grid.
export const LIST_PAGE_SIZE = 12;

const FIRST_PAGE = 1;

// Newest Applied On first. One `field,dir` value: separate items would send
// `sort=appliedOn&sort=desc`, which the API rejects.
const DEFAULT_SORT = 'appliedOn,desc';

export const jobApplicationQueries = {
  all: () => ['jobApplications'] as const,
  list: () =>
    queryOptions({
      queryKey: [...jobApplicationQueries.all(), 'list'] as const,
      queryFn: fetchJobApplicationPage,
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: [...jobApplicationQueries.all(), 'detail', id] as const,
      queryFn: () => fetchJobApplication(id),
    }),
};

async function fetchJobApplicationPage() {
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .GET('/api/job-applications', {
      params: {
        query: {
          page: toApiPage(FIRST_PAGE),
          size: LIST_PAGE_SIZE,
          sort: [DEFAULT_SORT],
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
