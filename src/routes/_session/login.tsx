import { createFileRoute, redirect } from '@tanstack/react-router';

import { isLoggedIn, LoginPage } from '@/features/auth/index.ts';

export const Route = createFileRoute('/_session/login')({
  beforeLoad: () => {
    if (isLoggedIn()) {
      throw redirect({ to: '/' });
    }
  },
  component: LoginPage,
});
