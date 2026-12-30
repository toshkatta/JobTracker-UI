import type { QueryClient } from '@tanstack/react-query';
import {
  createRouter,
  parseSearchWith,
  stringifySearchWith,
  type RouterHistory,
} from '@tanstack/react-router';

import { forgetCarriedEmailOnReturn } from '@/features/auth/index.ts';

import { ErrorScreen } from './ErrorScreen.tsx';
import { routeTree } from './routeTree.gen.ts';

type AppRouterOptions = {
  queryClient: QueryClient;
  // The browser's history when left out; tests pass a memory history.
  history?: RouterHistory;
};

// Each route catches its own errors, so a layout above a page that fails stays
// on screen.
export function createAppRouter({ queryClient, history }: AppRouterOptions) {
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history,
    defaultErrorComponent: ErrorScreen,
    parseSearch: parseSearchAsText,
    stringifySearch: stringifySearchReadably,
  });
  forgetCarriedEmailOnReturn(router.history);
  return router;
}

// Without the router's default JSON step, which reads `?q=1e3` as 1000 and puts
// quotes around such text. `true`, `false` and plain numbers still become values.
const parseSearchAsText = parseSearchWith((text) => text);
const stringifySearchAsText = stringifySearchWith(JSON.stringify);

// A comma and a colon need no escaping in a query, so a list and a time stay
// readable: `interview,offer`, not `interview%2Coffer`. Both parse the same.
function stringifySearchReadably(search: Record<string, unknown>) {
  return stringifySearchAsText(search)
    .replaceAll('%2C', ',')
    .replaceAll('%3A', ':');
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
