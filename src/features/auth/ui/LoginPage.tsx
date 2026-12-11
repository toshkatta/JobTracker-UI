import { Link } from '@tanstack/react-router';

import { CardPage } from '@/shared/ui/CardPage.tsx';
import { ThemeToggle } from '@/shared/ui/ThemeToggle.tsx';

import { LoginForm } from './LoginForm.tsx';

type LoginPageProps = {
  returnPath?: string;
};

export function LoginPage({ returnPath }: LoginPageProps) {
  return (
    <CardPage
      title="Log in"
      description="JobTracker keeps every job you apply for in one place."
      corner={<ThemeToggle />}
      footer={
        <>
          New to JobTracker?{' '}
          <Link to="/register" search={{ returnPath }}>
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm returnPath={returnPath} />
    </CardPage>
  );
}
