import { queryOptions } from '@tanstack/react-query';

import { apiClient } from '@/shared/api/client.ts';
import { fetchData } from '@/shared/api/fetchData.ts';
import type { components } from '@/shared/api/schema.d.ts';

import { createBearerHeader } from './bearerHeader.ts';
import {
  setLastUserId,
  watchForSessionEnd,
  watchForUserChange,
} from './session.ts';
import { waitForever } from './waitForever.ts';

export type User = components['schemas']['UserResponse'];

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

async function fetchCurrentUser(): Promise<User> {
  const hasSessionEnded = watchForSessionEnd();
  const hasUserChanged = watchForUserChange();
  const answer = fetchUser();
  await answer.catch(() => undefined);
  // An answer, or a failure, about whoever was logged in before says nothing.
  if (hasUserChanged()) {
    return (await hasSessionEnded()) ? waitForever() : fetchCurrentUser();
  }
  const user = await answer;
  setLastUserId(user.id);
  return user;
}

function fetchUser({ headers }: { headers?: Record<string, string> } = {}) {
  return fetchData({
    request: apiClient.GET('/api/users/me', { headers }),
    subject: 'the current user',
  });
}

// Not a query: clearing the cache would cancel it, and one that a later login
// has overtaken must leave nothing there.
export function fetchUserLoggedInElsewhere({
  accessToken,
}: {
  accessToken: string;
}) {
  return fetchUser({ headers: createBearerHeader({ accessToken }) });
}
