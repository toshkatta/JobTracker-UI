import type { QueryClient } from '@tanstack/react-query';
import type { RegisteredRouter } from '@tanstack/react-router';
import { useEffect } from 'react';

import { notify } from '@/shared/ui/notify.ts';

import {
  HOME_PATH,
  loginSearchFor,
  loginSearchSchema,
} from '../domain/returnPath.ts';
import { subscribeToSessionEvents, type SessionEvent } from './session.ts';

type FollowSessionEventsOptions = {
  router: RegisteredRouter;
  queryClient: QueryClient;
};

// Takes the User where a session event leads: to log in when their session
// can't be renewed or they logged out in another tab, with the page they were
// on as the return path; back to that page when they log in in another tab.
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

    // A logged-out tab shows only the login page, which holds the page to
    // return to.
    async function returnFromLogin() {
      const { returnPath } = loginSearchSchema.parse(
        router.state.location.search,
      );
      await router.navigate({ href: returnPath ?? HOME_PATH });
    }

    function followSessionEvent(event: SessionEvent) {
      switch (event) {
        case 'expired':
          return sendToLogin({ toast: 'Your session expired. Log in again.' });
        case 'loggedOutInAnotherTab':
          return sendToLogin({ toast: 'You were logged out in another tab.' });
        case 'loggedInInAnotherTab':
          return returnFromLogin();
      }
    }

    return subscribeToSessionEvents((event) => {
      void followSessionEvent(event);
    });
  }, [router, queryClient]);
}
