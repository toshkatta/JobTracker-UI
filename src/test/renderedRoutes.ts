import type { QueryClient } from '@tanstack/react-query';

import { isSessionSettling } from '@/features/auth/api/startUpSession.ts';

// Apart from renderRoute, so the setup file never imports the app's routes: a
// test file that mocks a feature must be the first to import it.
const renderedQueryClients = new Set<QueryClient>();

export function trackRenderedRoute(queryClient: QueryClient) {
  renderedQueryClients.add(queryClient);
}

// Queries and mutations count a request from the moment it is sent; the
// start-up refresh is tracked by the session.
export function isAnyRenderedRouteFetching() {
  return (
    isSessionSettling() ||
    [...renderedQueryClients].some(
      (queryClient) =>
        queryClient.isFetching() > 0 || queryClient.isMutating() > 0,
    )
  );
}

export function forgetRenderedRoutes() {
  renderedQueryClients.clear();
}
