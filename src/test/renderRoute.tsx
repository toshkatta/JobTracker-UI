import { QueryClient } from '@tanstack/react-query';
import { createMemoryHistory, createRouter } from '@tanstack/react-router';
import type { RequestHandler } from 'msw';
import { render } from 'vitest-browser-react';

import { AppProviders } from '@/app/AppProviders.tsx';
import { routeTree } from '@/app/routeTree.gen.ts';

import { worker } from './worker.ts';

type RenderRouteOptions = {
  url: string;
  // MSW handlers for the requests the route makes, built with `http` from
  // `./http.ts`. They are reset after each test.
  handlers?: RequestHandler[];
};

// Each test gets its own query cache and router, so no state leaks between
// tests. Retries are off so a failing request fails the test straight away.
export async function renderRoute({ url, handlers = [] }: RenderRouteOptions) {
  worker.use(...handlers);
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [url] }),
  });
  await router.load();

  const screen = await render(
    <AppProviders queryClient={queryClient} router={router} />,
  );
  // The router, so a test can check the URL the app ended up on.
  return { ...screen, router };
}
