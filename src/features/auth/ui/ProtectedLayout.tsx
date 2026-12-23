import { useSuspenseQuery } from '@tanstack/react-query';
import { Outlet } from '@tanstack/react-router';
import { Fragment } from 'react';

import { PageLayout } from '@/shared/ui/PageLayout.tsx';

import { userQueries } from '../api/userQueries.ts';
import { ProtectedHeader } from './ProtectedHeader.tsx';

// The route's loader has already fetched the User, so this never suspends.
export function ProtectedLayout() {
  const { data: user } = useSuspenseQuery(userQueries.current());

  return (
    <PageLayout header={<ProtectedHeader email={user.email} />}>
      {/* Another User gets fresh pages, never a form the last one half filled. */}
      <Fragment key={user.id}>
        <Outlet />
      </Fragment>
    </PageLayout>
  );
}
