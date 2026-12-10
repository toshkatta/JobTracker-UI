import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { RouterProvider, type AnyRouter } from '@tanstack/react-router';

import { Toaster } from '@/shared/ui/Toaster.tsx';
import { TooltipProvider } from '@/shared/ui/TooltipProvider.tsx';

import './registerApiMiddleware.ts';

type AppProvidersProps = {
  queryClient: QueryClient;
  router: AnyRouter;
};

// The provider tree the app runs in. Tests render routes through it too, with
// their own query client and router, so the two can't drift apart.
export function AppProviders({ queryClient, router }: AppProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <RouterProvider router={router} />
      </TooltipProvider>
      {/* Outside the router, so a toast shown just before a navigation stays
          on screen after it. */}
      <Toaster />
    </QueryClientProvider>
  );
}
