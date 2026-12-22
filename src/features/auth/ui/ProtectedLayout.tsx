import { useSuspenseQuery } from '@tanstack/react-query';
import { Outlet } from '@tanstack/react-router';

import { PageHeader } from '@/shared/ui/PageHeader.tsx';
import { PageLayoutContext } from '@/shared/ui/pageLayout.ts';
import { ThemeToggle } from '@/shared/ui/ThemeToggle.tsx';

import { userQueries } from '../api/userQueries.ts';
import { LogoutButton } from './LogoutButton.tsx';

// The route's loader has already fetched the User, so this never suspends.
export function ProtectedLayout() {
  const { data: user } = useSuspenseQuery(userQueries.current());

  return (
    <>
      <PageHeader appName="JobTracker" note={`Signed in as ${user.email}`}>
        <ThemeToggle />
        <LogoutButton />
      </PageHeader>
      {/* Another User gets fresh pages, never a form the last one half filled. */}
      <PageLayoutContext key={user.id} value>
        <Outlet />
      </PageLayoutContext>
    </>
  );
}
