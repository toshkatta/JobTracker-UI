import { createFileRoute, redirect } from '@tanstack/react-router';

import {
  isLoggedIn,
  ProtectedLayout,
  userQueries,
} from '@/features/auth/index.ts';

export const Route = createFileRoute('/_session/_protected')({
  beforeLoad: () => {
    if (!isLoggedIn()) {
      throw redirect({ to: '/login' });
    }
  },
  // The layout shows who is signed in, so the page waits for the User.
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(userQueries.current()),
  component: ProtectedLayout,
});
