import { queryOptions } from '@tanstack/react-query';

import { apiClient } from '@/shared/api/client.ts';

import { isLoggedIn, setLastUserId } from './session.ts';

export const userQueries = {
  all: () => ['users'] as const,
  current: () =>
    queryOptions({
      queryKey: [...userQueries.all(), 'current'] as const,
      queryFn: fetchCurrentUser,
      // A User can't change their email, so it is fetched once per session.
      staleTime: Infinity,
    }),
};

async function fetchCurrentUser() {
  const { data, response } = await apiClient.GET('/api/users/me');
  if (response.status !== 200 || data === undefined) {
    throw new Error(
      `The current user request failed with status ${response.status}`,
    );
  }
  // Once the session has ended, it may be about a User this tab never showed.
  if (isLoggedIn()) {
    setLastUserId({ id: data.id });
  }
  return data;
}
