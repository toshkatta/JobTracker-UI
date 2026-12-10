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
  const { returnPath } = Route.useSearch();
  return <LoginPage returnPath={returnPath} />;
}
