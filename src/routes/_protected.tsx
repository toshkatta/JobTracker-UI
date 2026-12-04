import { createFileRoute, redirect } from '@tanstack/react-router';

import { isLoggedIn, ProtectedLayout } from '@/features/auth/index.ts';

export const Route = createFileRoute('/_protected')({
  beforeLoad: () => {
    if (!isLoggedIn()) {
      throw redirect({ to: '/login' });
    }
  },
  component: ProtectedLayout,
});
