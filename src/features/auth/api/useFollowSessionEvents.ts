import type { QueryClient } from '@tanstack/react-query';
import type { RegisteredRouter } from '@tanstack/react-router';
import { useEffect } from 'react';

import { notify } from '@/shared/ui/notify.ts';

import {
  HOME_PATH,
  loginSearchFor,
  returnPathSearchSchema,
} from '../domain/returnPath.ts';
import {
  getLastUserId,
  isLoggedIn,
  markSessionEnded,
  setUserCheck,
  subscribeToSessionEvents,
  type SessionEvent,
} from './session.ts';
import { userQueries } from './userQueries.ts';

type FollowSessionEventsOptions = {
  router: RegisteredRouter;
  queryClient: QueryClient;
};

// Takes the router rather than reading it from context, so it listens before
// the first page loads: a refresh can fail while that page's loader waits.
export function useFollowSessionEvents({
  router,
  queryClient,
}: FollowSessionEventsOptions) {
  useEffect(() => {
    async function sendToLogin({ toast }: { toast: string }) {
      notify.info(toast);
      await router.navigate({
        to: '/login',
        search: loginSearchFor(router.state.location.href),
        // The session is gone, so unsaved changes can't be saved anyway.
        ignoreBlocker: true,
      });
      // After the protected pages are gone, so none refetches what's cleared.
      queryClient.clear();
    }

    // One User per browser: the shared refresh cookie now belongs to whoever
    // logged in. A User the tab can't confirm is treated as someone else.
    async function followLoginInAnotherTab() {
      const previousUserId = getLastUserId();
      const user = await queryClient
        .fetchQuery({ ...userQueries.current(), staleTime: 0 })
        .catch(() => undefined);
      // The session ended meanwhile, and that decides the page and the toast.
      if (!isLoggedIn()) {
        return;
      }
      const isOnLoginPage = router.matchRoute({ to: '/login' }) !== false;
      if (user !== undefined && user.id === previousUserId) {
        if (isOnLoginPage) {
          const { returnPath } = returnPathSearchSchema.parse(
            router.state.location.search,
          );
          await router.navigate({ href: returnPath ?? HOME_PATH });
        }
        return;
      }
      markSessionEnded();
      await router.navigate({
        href: HOME_PATH,
        ignoreBlocker: true,
      });
      // Everything goes, the User too: a page still on screen asks who is logged
      // in again, or fails to the error screen, never showing the old data.
      if (user === undefined) {
        queryClient.clear();
        return;
      }
      resetOtherQueries();
      notify.info(`You logged in as ${user.email} in another tab.`);
    }

    // Reset, not cleared: the new User's page may be asking already, and a
    // cleared query would never give it an answer.
    function resetOtherQueries() {
      const userQuery = queryClient
        .getQueryCache()
        .find({ queryKey: userQueries.current().queryKey });
      void queryClient.resetQueries({
        predicate: (query) => query !== userQuery,
      });
    }

    const followUpByEvent = {
      expired: () =>
        sendToLogin({ toast: 'Your session expired. Log in again.' }),
      loggedOutInAnotherTab: () =>
        sendToLogin({ toast: 'You were logged out in another tab.' }),
      loggedInInAnotherTab: () => {
        const check = followLoginInAnotherTab();
        setUserCheck(check);
        return check;
      },
    } satisfies Record<SessionEvent, () => Promise<void>>;

    return subscribeToSessionEvents((event) => {
      void followUpByEvent[event]();
    });
  }, [router, queryClient]);
}
