import { createFileRoute, redirect } from '@tanstack/react-router';

import {
  isLoggedIn,
  LoginPage,
  loginSearchSchema,
} from '@/features/auth/index.ts';

export const Route = createFileRoute('/_session/login')({
  validateSearch: loginSearchSchema,
  beforeLoad: () => {
    if (isLoggedIn()) {
      throw redirect({ to: '/' });
    }
  },
  component: LoginRoute,
});

function LoginRoute() {
  const { returnTo } = Route.useSearch();
  return <LoginPage returnTo={returnTo} />;
}
