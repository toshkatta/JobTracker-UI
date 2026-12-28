import type { QueryClient } from '@tanstack/react-query';

import { LOG_OUT_MUTATION_KEY } from './sessionMutations.ts';
import { userQueries, type User } from './userQueries.ts';

type UserCacheOptions = { queryClient: QueryClient };

// Replacing the User on screen would have the page under them ask for its data
// again, as the new one.
export function showUserIfNoneShown({
  queryClient,
  user,
}: UserCacheOptions & { user: User }) {
  queryClient.setQueryData(
    userQueries.current().queryKey,
    (shownUser) => shownUser ?? user,
  );
}

// Without one, no page that shows a User's data is on screen.
export function hasUserData({ queryClient }: UserCacheOptions) {
  return queryClient.getQueryData(userQueries.current().queryKey) !== undefined;
}

// For when no User's data is on screen. Loaders still waiting for the User, on
// this page or the next, get the new User.
export function startCacheOver({
  queryClient,
  user,
}: UserCacheOptions & { user: User | undefined }) {
  const currentUserQuery = userQueries.current();
  const { queryKey } = currentUserQuery;
  const userQuery = queryClient.getQueryCache().find({ queryKey });
  queryClient.removeQueries({ predicate: (query) => query !== userQuery });
  if (user !== undefined) {
    void queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData(queryKey, user);
    return;
  }
  // Cancelled silently, a request's waiters move on to the one that follows.
  void queryClient.cancelQueries({ queryKey }, { silent: true });
  void queryClient.prefetchQuery(currentUserQuery);
}

// Queries are reset, not cleared: the next User's page may be asking already,
// and a cleared query would never give it an answer.
export function forgetLastUser({
  queryClient,
  nextUser,
}: UserCacheOptions & { nextUser?: User }) {
  removeMutations({ queryClient });
  const { queryKey } = userQueries.current();
  if (nextUser !== undefined) {
    queryClient.setQueryData(queryKey, nextUser);
  }
  const userQuery = queryClient.getQueryCache().find({ queryKey });
  void queryClient.resetQueries({
    predicate: (query) => nextUser === undefined || query !== userQuery,
  });
}

// One that waited never settles, and would hold up the next save of its Note.
// "Log out" is about whoever is logged in, so it goes on.
function removeMutations({ queryClient }: UserCacheOptions) {
  const mutationCache = queryClient.getMutationCache();
  mutationCache
    .findAll({
      predicate: ({ options }) => options.mutationKey !== LOG_OUT_MUTATION_KEY,
    })
    .forEach((mutation) => {
      mutationCache.remove(mutation);
    });
}
