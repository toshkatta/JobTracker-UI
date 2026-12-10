import { useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

import { readSession, subscribeToSession } from './session.ts';
import { useLogIn, useLogOut } from './sessionMutations.ts';
import { userQueries } from './userQueries.ts';

export type SessionStatus = 'loading' | 'authenticated' | 'anonymous';

// How features read the session: whether a User is logged in, who they are,
// and how to log in and out. Tokens stay inside the auth feature.
export function useSession() {
  const session = useSyncExternalStore(subscribeToSession, readSession);
  const currentUser = useQuery({
    ...userQueries.current(),
    enabled: session.status === 'authenticated',
  });
  const { mutateAsync: logIn } = useLogIn();
  const { mutateAsync: logOut, isPending: isLoggingOut } = useLogOut();

  const status: SessionStatus = session.status;
  return { status, user: currentUser.data, logIn, logOut, isLoggingOut };
}
