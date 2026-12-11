import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { RouterProvider, type RegisteredRouter } from '@tanstack/react-router';

import { useSendToLoginOnExpiry } from '@/features/auth/index.ts';
import { Toaster } from '@/shared/ui/Toaster.tsx';
import { TooltipProvider } from '@/shared/ui/TooltipProvider.tsx';

import './registerApiMiddleware.ts';

type AppProvidersProps = {
  queryClient: QueryClient;
  router: RegisteredRouter;
};

// The provider tree the app runs in. Tests render routes through it too, with
// their own query client and router, so the two can't drift apart.
export function AppProviders({ queryClient, router }: AppProvidersProps) {
  useSendToLoginOnExpiry({ router, queryClient });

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
