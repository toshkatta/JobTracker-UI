import { dismissAllToasts } from '@/shared/ui/notify.ts';

import {
  endLoginCheck,
  startLoginCheck,
  waitForLoginCheck,
} from './loginCheck.ts';
import { listenToOtherTabs, tellOtherTabs } from './otherTabs.ts';

// The access token lives only here, in memory (ADR 0002).

type Session =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; accessToken: string };

export type SessionEvent =
  | 'expired'
  | 'loggedOutInAnotherTab'
  | 'loggedInInAnotherTab'
  | 'loggedInOverAnotherTab';

const LOADING: Session = { status: 'loading' };
const ANONYMOUS: Session = { status: 'anonymous' };

let session: Session = LOADING;
// Kept past a logout, to tell whether a login in another tab is the same User.
let lastUserId: string | undefined;
let endedSessionCount = 0;
// Logins and ended sessions, in any tab; a refresh keeps the User.
let userChangeCount = 0;
const listeners = new Set<() => void>();
const eventListeners = new Set<(event: SessionEvent) => void>();

export function getSession() {
  return session;
}

export function getAccessToken() {
  return session.status === 'authenticated' ? session.accessToken : undefined;
}

export function subscribeToSession(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function subscribeToSessionEvents(
  onEvent: (event: SessionEvent) => void,
) {
  eventListeners.add(onEvent);
  return () => {
    eventListeners.delete(onEvent);
  };
}

// The other tabs need the token: the Refresh Token that bought it is spent.
export function startSession({
  accessToken,
  obtainedBy,
}: {
  accessToken: string;
  obtainedBy: 'loggedIn' | 'refreshed';
}) {
  const isLogin = obtainedBy === 'loggedIn';
  const isOverAnotherTab = isLogin && session.status === 'authenticated';
  if (isLogin) {
    userChangeCount += 1;
    setLastUserId(undefined);
    endLoginCheck();
  }
  replaceSession({ status: 'authenticated', accessToken });
  tellOtherTabs({ type: obtainedBy, accessToken });
  // Another tab logged this one in before this form's login was answered.
  if (isOverAnotherTab) {
    announceSessionEvent('loggedInOverAnotherTab');
  }
}

// `undefined`: the next login in another tab can't be taken for the same User.
export function setLastUserId(id: string | undefined) {
  lastUserId = id;
}

export function getLastUserId() {
  return lastUserId;
}

export function clearSession() {
  replaceSession(ANONYMOUS);
}

export function logOutOfSession() {
  endSession();
  tellOtherTabs({ type: 'logout' });
}

// Not shared: each other tab finds out on its own next request.
export function expireSession() {
  endSession();
  announceSessionEvent('expired');
}

function endSession() {
  userChangeCount += 1;
  replaceSession(ANONYMOUS);
  markSessionEnded();
}

// Called alone when another User has logged in: the token here is already
// theirs, and stays.
export function markSessionEnded() {
  endedSessionCount += 1;
  endLoginCheck();
  dismissAllToasts();
}

export function getEndedSessionCount() {
  return endedSessionCount;
}

// For a request whose answer only the User who sent it may hear of. Call it on
// sending, and the function it returns once the answer is in.
export function watchForSessionEnd() {
  const countAtStart = endedSessionCount;
  return async function hasSessionEnded() {
    await waitForLoginCheck();
    return endedSessionCount !== countAtStart;
  };
}

// For an answer about the User, who may no longer be the one it was asked for.
export function watchForUserChange() {
  const countAtStart = userChangeCount;
  return function hasUserChanged() {
    return userChangeCount !== countAtStart;
  };
}

listenToOtherTabs((message) => {
  if (message.type === 'loggedIn' || message.type === 'refreshed') {
    // A tab starting up has no User yet, and a refresh keeps the User.
    const shouldFollow =
      session.status === 'anonymous' ||
      (session.status === 'authenticated' && message.type === 'loggedIn');
    if (shouldFollow) {
      userChangeCount += 1;
      startLoginCheck({ accessToken: message.accessToken });
    }
    replaceSession({
      status: 'authenticated',
      accessToken: message.accessToken,
    });
    if (shouldFollow) {
      announceSessionEvent('loggedInInAnotherTab');
    }
  }
  if (message.type === 'logout' && session.status === 'authenticated') {
    endSession();
    announceSessionEvent('loggedOutInAnotherTab');
  }
});

function announceSessionEvent(event: SessionEvent) {
  eventListeners.forEach((onEvent) => {
    onEvent(event);
  });
}

// Only for route tests, which share this module's memory.
export function resetSession() {
  lastUserId = undefined;
  endLoginCheck();
  replaceSession(LOADING);
}

function replaceSession(next: Session) {
  session = next;
  listeners.forEach((onChange) => {
    onChange();
  });
}

export function isLoggedIn() {
  return session.status === 'authenticated';
}
