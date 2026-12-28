import { useSuspenseQuery } from '@tanstack/react-query';
import { Outlet } from '@tanstack/react-router';
import { Fragment } from 'react';

import { PageLayout } from '@/shared/ui/PageLayout.tsx';

import { getEndedSessionCount } from '../api/session.ts';
import { userQueries } from '../api/userQueries.ts';
import { ProtectedHeader } from './ProtectedHeader.tsx';

// The route's loader has already fetched the User, so this never suspends.
export function ProtectedLayout() {
  const { data: user } = useSuspenseQuery(userQueries.current());

  return (
    <PageLayout header={<ProtectedHeader email={user.email} />}>
      {/* A new session gets fresh pages, never a form the last one half filled.
          The count isn't reactive: replacing the User renders this again. */}
      <Fragment key={getEndedSessionCount()}>
        <Outlet />
      </Fragment>
    </PageLayout>
  );
}
