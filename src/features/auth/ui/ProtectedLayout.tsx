import { Outlet } from '@tanstack/react-router';

import { PageHeader } from '@/shared/ui/PageHeader.tsx';
import { ThemeToggle } from '@/shared/ui/ThemeToggle.tsx';

import { useSession } from '../api/useSession.ts';

export function ProtectedLayout() {
  const { user } = useSession();

  return (
    <>
      <PageHeader
        appName="JobTracker"
        note={user !== undefined ? `Signed in as ${user.email}` : undefined}
      >
        <ThemeToggle />
      </PageHeader>
      <Outlet />
    </>
  );
}
