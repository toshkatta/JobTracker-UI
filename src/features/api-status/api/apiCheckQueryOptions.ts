import { queryOptions } from '@tanstack/react-query';

import { apiClient } from '@/shared/api/client.ts';

const API_CHECK_QUERY_KEY = ['apiCheck'] as const;

type ApiCheck =
  { kind: 'signedIn'; email: string } | { kind: 'refused'; status: number };

// Resolves for every answer, errors included, so the page can show it; only a
// request that gets no answer at all rejects.
export const apiCheckQueryOptions = queryOptions({
  queryKey: API_CHECK_QUERY_KEY,
  queryFn: async (): Promise<ApiCheck> => {
    const { data, response } = await apiClient.GET('/api/users/me');
    if (response.status === 200 && data !== undefined) {
      return { kind: 'signedIn', email: data.email };
    }
    return { kind: 'refused', status: response.status };
  },
});
