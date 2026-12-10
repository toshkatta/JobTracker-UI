import { createFileRoute, redirect } from '@tanstack/react-router';

import {
  isLoggedIn,
  loginSearchFor,
  ProtectedLayout,
  userQueries,
} from '@/features/auth/index.ts';

export const Route = createFileRoute('/_session/_protected')({
  beforeLoad: ({ location }) => {
    if (!isLoggedIn()) {
      throw redirect({ to: '/login', search: loginSearchFor(location.href) });
    }
  },
  // The layout shows who is signed in, so the page waits for the User.
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(userQueries.current()),
  component: ProtectedLayout,
});
