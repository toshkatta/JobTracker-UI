import { useSuspenseQuery } from '@tanstack/react-query';
import { Outlet } from '@tanstack/react-router';
import { Fragment } from 'react';

import { EllipsisText } from '@/shared/ui/EllipsisText.tsx';
import { PageHeader } from '@/shared/ui/PageHeader.tsx';
import { PageLayout } from '@/shared/ui/PageLayout.tsx';
import { ThemeToggle } from '@/shared/ui/ThemeToggle.tsx';
import { VisuallyHidden } from '@/shared/ui/VisuallyHidden.tsx';

import { userQueries } from '../api/userQueries.ts';
import { LogoutButton } from './LogoutButton.tsx';

// The route's loader has already fetched the User, so this never suspends.
export function ProtectedLayout() {
  const { data: user } = useSuspenseQuery(userQueries.current());

  return (
    <PageLayout
      header={
        <PageHeader
          appName="JobTracker"
          note={
            <>
              <VisuallyHidden>Signed in as </VisuallyHidden>
              <EllipsisText text={user.email} />
            </>
          }
        >
          <ThemeToggle />
          <LogoutButton />
        </PageHeader>
      }
    >
      {/* Another User gets fresh pages, never a form the last one half filled. */}
      <Fragment key={user.id}>
        <Outlet />
      </Fragment>
    </PageLayout>
  );
}
