import { createFileRoute, redirect } from '@tanstack/react-router';

import {
  isLoggedIn,
  loginSearchSchema,
  RegisterPage,
} from '@/features/auth/index.ts';

export const Route = createFileRoute('/_session/register')({
  validateSearch: loginSearchSchema,
  beforeLoad: () => {
    if (isLoggedIn()) {
      throw redirect({ to: '/' });
    }
  },
  component: RegisterRoute,
});

function RegisterRoute() {
  const { returnPath } = Route.useSearch();
  return <RegisterPage returnPath={returnPath} />;
}
