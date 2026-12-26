import { queryOptions } from '@tanstack/react-query';

import { apiClient } from '@/shared/api/client.ts';
import { fetchData } from '@/shared/api/fetchData.ts';

import { toAppliedOnBounds } from '../domain/appliedOnFilter.ts';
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

function fetchJobApplicationPage({
  searchText,
  statuses,
  appliedOn,
  sort,
  direction,
  page,
}: ListView) {
  return fetchData({
    request: apiClient.GET('/api/job-applications', {
      params: {
        query: {
          q: searchText === '' ? undefined : searchText,
          // One `status` per code: `status=INTERVIEW&status=OFFER`.
          status: statuses.map(toStatusCode),
          // The clock is read on every load, so a refetch moves a preset's start.
          ...toAppliedOnBounds({ range: appliedOn, now: new Date() }),
          page: toApiPage(page),
          size: LIST_PAGE_SIZE,
          // One `field,dir` value: separate items would send
          // `sort=salary&sort=asc`, which the API rejects.
          sort: [`${sort},${direction}`],
        },
      },
    }),
    subject: 'the job applications',
  });
}

function fetchJobApplication(id: string) {
  return fetchData({
    request: apiClient.GET('/api/job-applications/{id}', {
      params: { path: { id } },
    }),
    subject: `job application ${id}`,
  });
}
