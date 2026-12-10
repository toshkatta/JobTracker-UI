import type { QueryClient } from '@tanstack/react-query';
import type { RegisteredRouter } from '@tanstack/react-router';
import { useEffect } from 'react';

import { notify } from '@/shared/ui/notify.ts';

import { loginSearchFor } from '../domain/returnPath.ts';
import { subscribeToSessionExpiry } from './session.ts';

type SendToLoginOptions = {
  router: RegisteredRouter;
  queryClient: QueryClient;
};

// Sends the User to log in when their session can't be renewed, with the page
// they were on as the return path. It takes the router rather than reading it
// from context, so the provider tree can listen before the first page loads:
// a renewal can fail while that page's loader is still waiting.
export function useSendToLoginOnExpiry({
  router,
  queryClient,
}: SendToLoginOptions) {
  useEffect(() => {
    async function sendToLogin() {
      notify.info('Your session expired. Log in again.');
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

    return subscribeToSessionExpiry(() => {
      void sendToLogin();
    });
  }, [router, queryClient]);
}
