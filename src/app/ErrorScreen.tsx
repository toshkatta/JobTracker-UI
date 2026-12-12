import { useLocation, type ErrorComponentProps } from '@tanstack/react-router';

import { Button } from '@/shared/ui/Button.tsx';
import { CardPage } from '@/shared/ui/CardPage.tsx';
import { useIsInsidePageLayout } from '@/shared/ui/pageLayout.ts';
import { StandaloneLink } from '@/shared/ui/StandaloneLink.tsx';
import { ThemeToggle } from '@/shared/ui/ThemeToggle.tsx';

import styles from './ErrorScreen.module.css';

// The last resort for an error no route handles. Inside a layout it takes the
// page's place and the layout stays; with none it takes the whole screen.
export function ErrorScreen({ error }: ErrorComponentProps) {
  const isInsidePageLayout = useIsInsidePageLayout();
  const isOnHome = useLocation({
    select: (location) => location.pathname === '/',
  });

  return (
    <CardPage
      title="Something went wrong"
      description="We couldn't show this page."
      corner={isInsidePageLayout ? undefined : <ThemeToggle />}
    >
      <div className={styles.actions}>
        <Button
          variant="primary"
          isFullWidth
          onClick={() => {
            window.location.reload();
          }}
        >
          Reload the page
        </Button>
        {/* On home, the link would lead where the User already is. */}
        {!isOnHome && (
          <StandaloneLink to="/">Go to the home page</StandaloneLink>
        )}
      </div>
      {import.meta.env.DEV && (
        <p className={styles.devHint}>{messageOf(error)}</p>
      )}
    </CardPage>
  );
}

// Anything can be thrown, not only an Error.
function messageOf(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
