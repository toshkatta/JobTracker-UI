import { createFileRoute, redirect } from '@tanstack/react-router';

import {
  isLoggedIn,
  RegisterPage,
  returnPathSearchSchema,
} from '@/features/auth/index.ts';

export const Route = createFileRoute('/_session/register')({
  validateSearch: returnPathSearchSchema,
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
