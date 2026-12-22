import { QueryClient } from '@tanstack/react-query';

import { shouldRetryRequest } from '@/shared/api/retry.ts';

type AppQueryClientOptions = {
  // Tests turn retries off, so a failing request fails at once.
  shouldRetry?: boolean;
};

// A request sent with the connection lost fails and says so, rather than
// waiting unseen for it to return, as TanStack Query's default has it.
export function createAppQueryClient({
  shouldRetry = true,
}: AppQueryClientOptions = {}) {
  return new QueryClient({
    defaultOptions: {
      queries: {
        networkMode: 'always',
        // Off by default in that mode.
        refetchOnReconnect: true,
        retry: shouldRetry && shouldRetryRequest,
      },
      mutations: { networkMode: 'always' },
    },
  });
}
