import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { RouterProvider, type AnyRouter } from '@tanstack/react-router';

type AppProvidersProps = {
  queryClient: QueryClient;
  router: AnyRouter;
};

// The provider tree the app runs in. Tests render routes through it too, with
// their own query client and router, so the two can't drift apart.
export function AppProviders({ queryClient, router }: AppProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
