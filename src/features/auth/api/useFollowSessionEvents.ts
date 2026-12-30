import type { QueryClient } from '@tanstack/react-query';
import type { NavigateOptions, RegisteredRouter } from '@tanstack/react-router';
import { useEffect } from 'react';

import { notify } from '@/shared/ui/notify.ts';

import {
  HOME_PATH,
  loginSearchFor,
  returnPathSearchSchema,
} from '../domain/returnPath.ts';
import { forgetCarriedEmail } from './forgetCarriedEmail.ts';
import { endLoginCheck, getLoginBeingChecked } from './loginCheck.ts';
import {
  getEndedSessionCount,
  getLastUserId,
  markSessionEnded,
  setLastUserId,
  subscribeToSessionEvents,
  type SessionEvent,
} from './session.ts';
import { stopWaitingQueries } from './stopWaitingQueries.ts';
import {
  forgetLastUser,
  hasUserData,
  showUserIfNoneShown,
  startCacheOver,
} from './userCache.ts';
import { fetchUserLoggedInElsewhere, type User } from './userQueries.ts';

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
      stopWaitingQueries({ queryClient });
      await leaveWithoutCarriedEmail({
        to: '/login',
        search: getLoginSearch(),
        // The session is gone, so unsaved changes can't be saved anyway.
        ignoreBlocker: true,
      });
      // After the protected pages are gone, so none refetches what's cleared.
      queryClient.clear();
    }

    // Somebody has logged in by now, so login gives up the email it holds.
    function leaveWithoutCarriedEmail(options: NavigateOptions) {
      forgetCarriedEmail(router.history);
      return router.navigate(options);
    }

    // The login and register pages know where the User was going already.
    function getLoginSearch() {
      const isOnFormPage = isOnPage('/login') || isOnPage('/register');
      return isOnFormPage
        ? getReturnPathSearch()
        : loginSearchFor(router.state.location.href);
    }

    function isOnPage(path: '/login' | '/register') {
      return router.matchRoute({ to: path }) !== false;
    }

    // The page on screen, as matchRoute reads it: a page the User is going to
    // waits for the login's check, and has no return path of its own.
    function getReturnPathSearch() {
      const { resolvedLocation, location } = router.state;
      return returnPathSearchSchema.parse(
        (resolvedLocation ?? location).search,
      );
    }

    // One User per browser: the shared refresh cookie now belongs to whoever
    // logged in. A User the tab can't confirm is treated as someone else.
    async function followLoginInAnotherTab() {
      const loginCheck = getLoginBeingChecked();
      if (loginCheck === undefined) {
        return;
      }
      const user = await fetchUserLoggedInElsewhere(loginCheck).catch(
        () => undefined,
      );
      // A later login, or the end of the session, decides instead.
      if (getLoginBeingChecked() !== loginCheck) {
        return;
      }
      await (user !== undefined && user.id === getLastUserId()
        ? carryOnAsSameUser(user)
        : startOverAsAnotherUser(user));
    }

    async function carryOnAsSameUser(user: User) {
      showUserIfNoneShown({ queryClient, user });
      endLoginCheck();
      if (isOnPage('/login')) {
        const { returnPath } = getReturnPathSearch();
        await leaveWithoutCarriedEmail({ href: returnPath ?? HOME_PATH });
      }
    }

    async function startOverAsAnotherUser(user: User | undefined) {
      const isUserDataShown = hasUserData({ queryClient });
      markSessionEnded();
      const sessionCount = getEndedSessionCount();
      setLastUserId(user?.id);
      if (isUserDataShown) {
        stopWaitingQueries({ queryClient });
      } else {
        // Now rather than below, where home has already asked for its own.
        startCacheOver({ queryClient, user });
      }
      await leaveWithoutCarriedEmail({ href: HOME_PATH, ignoreBlocker: true });
      // The session ended again meanwhile, and what followed clears the cache.
      if (getEndedSessionCount() !== sessionCount) {
        return;
      }
      if (isUserDataShown) {
        forgetLastUser({ queryClient, nextUser: user });
      }
      if (user !== undefined) {
        notify.info(`You logged in as ${user.email} in another tab.`);
      }
    }

    // The form goes to its return path itself.
    function startOverAsUserLoggedInHere() {
      markSessionEnded();
      if (hasUserData({ queryClient })) {
        forgetLastUser({ queryClient });
      } else {
        // A page may have loaded data before the tab knew whose login it had.
        startCacheOver({ queryClient, user: undefined });
      }
    }

    const followUpByEvent = {
      expired: () =>
        sendToLogin({ toast: 'Your session expired. Log in again.' }),
      loggedOutInAnotherTab: () =>
        sendToLogin({ toast: 'You were logged out in another tab.' }),
      loggedInInAnotherTab: followLoginInAnotherTab,
      loggedInOverAnotherTab: startOverAsUserLoggedInHere,
    } satisfies Record<SessionEvent, () => Promise<void> | void>;

    return subscribeToSessionEvents((event) => {
      void followUpByEvent[event]();
    });
  }, [router, queryClient]);
}
