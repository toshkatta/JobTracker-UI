import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { RouterProvider, type RegisteredRouter } from '@tanstack/react-router';

import { useFollowSessionEvents } from '@/features/auth/index.ts';
import { Toaster } from '@/shared/ui/Toaster.tsx';
import { TooltipProvider } from '@/shared/ui/TooltipProvider.tsx';

import './registerApiMiddleware.ts';

type AppProvidersProps = {
  queryClient: QueryClient;
  router: RegisteredRouter;
};

// Tests render routes through it too, so the app and the tests can't drift
// apart.
export function AppProviders({ queryClient, router }: AppProvidersProps) {
  useFollowSessionEvents({ router, queryClient });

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
