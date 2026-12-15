import { QueryClient } from '@tanstack/react-query';
import { createMemoryHistory } from '@tanstack/react-router';
import type { RequestHandler } from 'msw';
import { render } from 'vitest-browser-react';

import { AppProviders } from '@/app/AppProviders.tsx';
import { createAppRouter } from '@/app/createAppRouter.ts';
import { forgetSessionStartUp } from '@/features/auth/api/startUpSession.ts';

import { trackRenderedRoute } from './renderedRoutes.ts';
import { worker } from './worker.ts';

type RenderRouteOptions = {
  url: string;
  // Built with `http` from `./http.ts`; reset after each test.
  handlers?: RequestHandler[];
};

// Each render is an app start, with its own cache, router and start-up refresh.
// Retries are off, so a failing request fails the test at once.
export async function renderRoute({ url, handlers = [] }: RenderRouteOptions) {
  worker.use(...handlers);
  forgetSessionStartUp();
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  trackRenderedRoute(queryClient);
  const router = createAppRouter({
    queryClient,
    history: createMemoryHistory({ initialEntries: [url] }),
  });
  // The router loads once rendered, as the app's does.
  const screen = await render(
    <AppProviders queryClient={queryClient} router={router} />,
  );
  return { ...screen, router };
}
