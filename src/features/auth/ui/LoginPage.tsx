import { CardPage } from '@/shared/ui/CardPage.tsx';
import { ThemeToggle } from '@/shared/ui/ThemeToggle.tsx';

import { LoginForm } from './LoginForm.tsx';

export function LoginPage() {
  return (
    <CardPage
      title="Log in"
      description="JobTracker keeps every job you apply for in one place."
      corner={<ThemeToggle />}
    >
      <LoginForm />
    </CardPage>
  );
}
