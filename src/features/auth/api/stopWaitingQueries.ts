import type { QueryClient } from '@tanstack/react-query';

// Call it once a session has ended, before leaving its pages. What waited is
// never answered, and the next page's loader would wait on the same request.
export function stopWaitingQueries({
  queryClient,
}: {
  queryClient: QueryClient;
}) {
  void queryClient.cancelQueries();
}
