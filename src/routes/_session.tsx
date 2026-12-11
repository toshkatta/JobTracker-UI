import { createFileRoute, Outlet } from '@tanstack/react-router';

import {
  isLoggedIn,
  settleSession,
  userQueries,
} from '@/features/auth/index.ts';
import { PageLoading } from '@/shared/ui/PageLoading.tsx';
import { SPINNER_DELAY_MS } from '@/shared/ui/Spinner.tsx';

// Nothing under it renders until the session is checked and, if logged in,
// the User is known. A page loading its own data never shows this spinner.
export const Route = createFileRoute('/_session')({
  beforeLoad: () => settleSession(),
  // A page load waits for the User here, under the spinner. After a login,
  // `_protected` waits on the same request, keeping login up, and shows errors.
  loader: async ({ context }) => {
    if (isLoggedIn()) {
      await context.queryClient.prefetchQuery(userQueries.current());
    }
  },
  pendingMs: SPINNER_DELAY_MS,
  pendingComponent: () => <PageLoading label="Checking your session" />,
  component: Outlet,
});
