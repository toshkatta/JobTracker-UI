import { Link } from '@tanstack/react-router';

import { CardPage } from '@/shared/ui/CardPage.tsx';
import { ThemeToggle } from '@/shared/ui/ThemeToggle.tsx';

import { RegisterForm } from './RegisterForm.tsx';

type RegisterPageProps = {
  returnPath?: string;
};

export function RegisterPage({ returnPath }: RegisterPageProps) {
  return (
    <CardPage
      title="Create an account"
      description="JobTracker keeps every job you apply for in one place."
      corner={<ThemeToggle />}
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" search={{ returnPath }}>
            Log in
          </Link>
        </>
      }
    >
      <RegisterForm returnPath={returnPath} />
    </CardPage>
  );
}
