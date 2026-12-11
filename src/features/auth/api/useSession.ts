import { useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

import { getSession, subscribeToSession } from './session.ts';
import { useLogIn, useLogOut } from './sessionMutations.ts';
import { userQueries } from './userQueries.ts';

export type SessionStatus = 'loading' | 'authenticated' | 'anonymous';

export function useSession() {
  const session = useSyncExternalStore(subscribeToSession, getSession);
  const currentUser = useQuery({
    ...userQueries.current(),
    enabled: session.status === 'authenticated',
  });
  const { mutateAsync: logIn } = useLogIn();
  const { logOut, isLoggingOut } = useLogOut();

  const status: SessionStatus = session.status;
  return { status, user: currentUser.data, logIn, logOut, isLoggingOut };
}
