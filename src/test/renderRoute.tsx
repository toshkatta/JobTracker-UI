import { QueryClient } from '@tanstack/react-query';
import { createMemoryHistory, createRouter } from '@tanstack/react-router';
import type { RequestHandler } from 'msw';
import { render } from 'vitest-browser-react';

import { AppProviders } from '@/app/AppProviders.tsx';
import { routeTree } from '@/app/routeTree.gen.ts';
import {
  forgetSessionStartUp,
  isSessionSettling,
} from '@/features/auth/api/startUpSession.ts';

import { worker } from './worker.ts';

type RenderRouteOptions = {
  url: string;
  // Built with `http` from `./http.ts`; reset after each test.
  handlers?: RequestHandler[];
};

const renderedQueryClients = new Set<QueryClient>();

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

// Each render is an app start, with its own query cache, router and start-up
// refresh. Retries are off, so a failing request fails the test at once. The
// router loads once rendered, as the app's does, so a test sees what shows.
export async function renderRoute({ url, handlers = [] }: RenderRouteOptions) {
  worker.use(...handlers);
  forgetSessionStartUp();
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  renderedQueryClients.add(queryClient);
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [url] }),
  });
  const screen = await render(
    <AppProviders queryClient={queryClient} router={router} />,
  );
  return { ...screen, router };
}
