import { useLocation, type ErrorComponentProps } from '@tanstack/react-router';

import { reloadPage } from '@/shared/page/reloadPage.ts';
import { Button } from '@/shared/ui/Button.tsx';
import { CardPage } from '@/shared/ui/CardPage.tsx';
import { StandaloneLink } from '@/shared/ui/StandaloneLink.tsx';
import { ThemeToggle } from '@/shared/ui/ThemeToggle.tsx';

import styles from './ErrorScreen.module.css';

// The last resort for an error no route handles.
export function ErrorScreen({ error }: ErrorComponentProps) {
  const isOnHome = useLocation({
    select: (location) => location.pathname === '/',
  });

  return (
    <CardPage
      title="Something went wrong"
      description="We couldn't show this page."
      corner={<ThemeToggle />}
    >
      <div className={styles.actions}>
        <Button variant="primary" isFullWidth onClick={reloadPage}>
          Reload the page
        </Button>
        {/* On home, the link would lead where the User already is. */}
        {!isOnHome && (
          <StandaloneLink to="/">Go to the home page</StandaloneLink>
        )}
      </div>
      {import.meta.env.DEV && (
        <p className={styles.devHint}>{describeError(error)}</p>
      )}
    </CardPage>
  );
}

// Anything can be thrown, not only an Error.
function describeError(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
