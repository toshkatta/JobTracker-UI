import {
  createBrowserHistory,
  createMemoryHistory,
  type RouterHistory,
} from '@tanstack/react-router';
import type { RequestHandler } from 'msw';
import { onTestFinished } from 'vitest';
import { render } from 'vitest-browser-react';

import { AppProviders } from '@/app/AppProviders.tsx';
import { createAppQueryClient } from '@/app/createAppQueryClient.ts';
import { createAppRouter } from '@/app/createAppRouter.ts';
import { forgetSessionStartUp } from '@/features/auth/api/startUpSession.ts';

import { trackRenderedRoute } from './renderedRoutes.ts';
import { worker } from './worker.ts';

type RenderRouteOptions = {
  url: string;
  // Built with `http` from `./http.ts`; reset after each test.
  handlers?: RequestHandler[];
  // For a test of the unsaved-changes guard, which a memory history's back
  // never asks, or of what a history entry holds.
  shouldUseBrowserHistory?: boolean;
};

// Each render is an app start, with its own cache, router and start-up refresh.
// Retries are off, so a failing request fails the test at once.
export async function renderRoute({
  url,
  handlers = [],
  shouldUseBrowserHistory = false,
}: RenderRouteOptions) {
  worker.use(...handlers);
  return startApp(
    shouldUseBrowserHistory
      ? createTestPageHistory(url)
      : createMemoryHistory({ initialEntries: [url] }),
  );
}

// Loads the page again on the history entry on screen, with the same handlers.
export async function renderAgain({
  router,
  unmount,
}: Awaited<ReturnType<typeof renderRoute>>) {
  await unmount();
  return startApp(router.history);
}

async function startApp(history: RouterHistory) {
  forgetSessionStartUp();
  const queryClient = createAppQueryClient({ shouldRetry: false });
  trackRenderedRoute(queryClient);
  const router = createAppRouter({ queryClient, history });
  // The router loads once rendered, as the app's does.
  const screen = await render(
    <AppProviders queryClient={queryClient} router={router} />,
  );
  return { ...screen, router };
}

// Puts the test page at `url` for this test, then back at its own address.
function createTestPageHistory(url: string) {
  const testPageHref = window.location.href;
  window.history.pushState(null, '', url);
  const history = createBrowserHistory();
  onTestFinished(() => {
    history.destroy();
    window.history.pushState(null, '', testPageHref);
  });
  return history;
}
