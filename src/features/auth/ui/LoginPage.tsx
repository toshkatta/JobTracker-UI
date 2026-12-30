import { Link, useLocation, useRouter } from '@tanstack/react-router';

import { useTabTitle } from '@/shared/page/tabTitle.ts';
import { CardPage } from '@/shared/ui/CardPage.tsx';
import { ThemeToggle } from '@/shared/ui/ThemeToggle.tsx';

import { forgetCarriedEmail } from '../api/forgetCarriedEmail.ts';
import { getCarriedEmail } from '../domain/carriedEmail.ts';
import { LoginForm } from './LoginForm.tsx';

type LoginPageProps = {
  returnPath?: string;
};

export function LoginPage({ returnPath }: LoginPageProps) {
  useTabTitle('Log in');
  const { history } = useRouter();
  const carriedEmail = useLocation({
    select: ({ state }) => getCarriedEmail(state),
  });

  return (
    <CardPage
      title="Log in"
      description="JobTracker keeps every job you apply for in one place."
      corner={<ThemeToggle />}
      footer={
        <>
          New to JobTracker?{' '}
          <Link
            to="/register"
            search={{ returnPath }}
            onClick={() => {
              forgetCarriedEmail(history);
            }}
          >
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm returnPath={returnPath} carriedEmail={carriedEmail} />
    </CardPage>
  );
}
