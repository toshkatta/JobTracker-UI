import { QueryClient } from '@tanstack/react-query';

import { shouldRetryRequest } from '@/shared/api/retry.ts';

export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: shouldRetryRequest } },
});
