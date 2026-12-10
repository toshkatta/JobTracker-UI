import { CardPage } from '@/shared/ui/CardPage.tsx';
import { ThemeToggle } from '@/shared/ui/ThemeToggle.tsx';

import { LoginForm } from './LoginForm.tsx';

type LoginPageProps = {
  returnTo?: string;
};

export function LoginPage({ returnTo }: LoginPageProps) {
  return (
    <CardPage
      title="Log in"
      description="JobTracker keeps every job you apply for in one place."
      corner={<ThemeToggle />}
    >
      <LoginForm returnTo={returnTo} />
    </CardPage>
  );
}
