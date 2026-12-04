import { createFileRoute, redirect } from '@tanstack/react-router';

import { isLoggedIn, ProtectedLayout } from '@/features/auth/index.ts';

// Every route under this one needs a logged-in User.
export const Route = createFileRoute('/_protected')({
  beforeLoad: () => {
    if (!isLoggedIn()) {
      throw redirect({ to: '/login' });
    }
  },
  component: ProtectedLayout,
});
