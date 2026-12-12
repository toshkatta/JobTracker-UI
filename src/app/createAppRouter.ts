import type { QueryClient } from '@tanstack/react-query';
import { createRouter, type RouterHistory } from '@tanstack/react-router';

import { ErrorScreen } from './ErrorScreen.tsx';
import { routeTree } from './routeTree.gen.ts';

type AppRouterOptions = {
  queryClient: QueryClient;
  // The browser's history when left out; tests pass a memory history.
  history?: RouterHistory;
};

// The app and the route tests both build their router here. Each route catches
// its own errors, so a layout above a page that fails stays on screen.
export function createAppRouter({ queryClient, history }: AppRouterOptions) {
  return createRouter({
    routeTree,
    context: { queryClient },
    history,
    defaultErrorComponent: ErrorScreen,
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
