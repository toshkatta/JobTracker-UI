import { QueryClient } from '@tanstack/react-query';

import { shouldRetryRequest } from '@/shared/api/retry.ts';

declare global {
  interface Window {
    // Where the TanStack Query browser extension finds the app's cache.
    __TANSTACK_QUERY_CLIENT__?: QueryClient;
  }
}

export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: shouldRetryRequest } },
});

// Only the dev server shows the cache to the extension.
if (import.meta.env.DEV) {
  window.__TANSTACK_QUERY_CLIENT__ = queryClient;
}
