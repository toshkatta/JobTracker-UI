import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';

import { UnsavedChangesProvider } from '@/shared/ui/UnsavedChangesProvider.tsx';

// What every route's beforeLoad and loader receive. The app and each route
// test pass their own query client, so loaders fill the cache components read.
type RouterContext = {
  queryClient: QueryClient;
};

export const Route = createRootRouteWithContext<RouterContext>()({
  component: () => (
    <UnsavedChangesProvider>
      <Outlet />
    </UnsavedChangesProvider>
  ),
});
