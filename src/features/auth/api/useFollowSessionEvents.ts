import type { QueryClient } from '@tanstack/react-query';
import type { RegisteredRouter } from '@tanstack/react-router';
import { useEffect } from 'react';

import { notify } from '@/shared/ui/notify.ts';

import {
  HOME_PATH,
  loginSearchFor,
  loginSearchSchema,
} from '../domain/returnPath.ts';
import {
  readLastUserId,
  subscribeToSessionEvents,
  type SessionEvent,
} from './session.ts';
import { userQueries } from './userQueries.ts';

type FollowSessionEventsOptions = {
  router: RegisteredRouter;
  queryClient: QueryClient;
};

// Takes the User where a session event leads: to log in when their session
// can't be renewed or they logged out in another tab, with the page they were
// on as the return path; back to that page, or home for a different User,
// when someone logs in in another tab.
// It takes the router rather than reading it from context, so the provider
// tree can listen before the first page loads: a refresh can fail while that
// page's loader is still waiting.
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
        // A forced navigation: the session has ended, so unsaved changes
        // can't be saved anyway.
        ignoreBlocker: true,
      });
      // Only once the protected pages are gone, so none of them refetches
      // what is cleared. Nothing of this User's may reach the next one.
      queryClient.clear();
    }

    // One User per browser: the refresh cookie all tabs share now belongs to
    // whoever logged in. The same User is taken back to the page they were
    // on; anyone else, or a User the tab can't confirm because the request
    // got no answer, starts at home with nothing of the previous User's.
    async function followLoginInAnotherTab() {
      const previousUserId = readLastUserId();
      const user = await queryClient
        .fetchQuery({ ...userQueries.current(), staleTime: 0 })
        .catch(() => undefined);
      const isOnLoginPage = router.matchRoute({ to: '/login' }) !== false;
      if (user !== undefined && user.id === previousUserId) {
        if (isOnLoginPage) {
          const { returnPath } = loginSearchSchema.parse(
            router.state.location.search,
          );
          await router.navigate({ href: returnPath ?? HOME_PATH });
        }
        return;
      }
      await router.navigate({
        href: HOME_PATH,
        // A forced navigation: the page belongs to a session that is gone.
        ignoreBlocker: true,
      });
      // Only once the previous User's pages are gone, so none of them
      // refetches what is cleared.
      queryClient.clear();
      if (user !== undefined) {
        queryClient.setQueryData(userQueries.current().queryKey, user);
        notify.info(`You logged in as ${user.email} in another tab.`);
      }
    }

    function followSessionEvent(event: SessionEvent) {
      switch (event) {
        case 'expired':
          return sendToLogin({ toast: 'Your session expired. Log in again.' });
        case 'loggedOutInAnotherTab':
          return sendToLogin({ toast: 'You were logged out in another tab.' });
        case 'loggedInInAnotherTab':
          return followLoginInAnotherTab();
      }
    }

    return subscribeToSessionEvents((event) => {
      void followSessionEvent(event);
    });
  }, [router, queryClient]);
}
