import { createFileRoute, Outlet } from '@tanstack/react-router';

import { settleSession } from '@/features/auth/index.ts';
import { PageLoading } from '@/shared/ui/PageLoading.tsx';
import { SPINNER_DELAY_MS } from '@/shared/ui/Spinner.tsx';

// The routes that depend on whether a User is logged in: none of them renders
// until the start-up refresh settles. The spinner belongs to this check alone,
// so a protected page loading its own data after login doesn't show it.
export const Route = createFileRoute('/_session')({
  beforeLoad: () => settleSession(),
  pendingMs: SPINNER_DELAY_MS,
  pendingComponent: () => <PageLoading label="Checking your session" />,
  component: Outlet,
});
