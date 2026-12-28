import { dismissAllToasts } from '@/shared/ui/notify.ts';

import { listenToOtherTabs, tellOtherTabs } from './otherTabs.ts';

// The access token lives only here, in memory (ADR 0002).

type Session =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; accessToken: string };

export type SessionEvent =
  'expired' | 'loggedOutInAnotherTab' | 'loggedInInAnotherTab';

const LOADING: Session = { status: 'loading' };
const ANONYMOUS: Session = { status: 'anonymous' };

let session: Session = LOADING;
// Kept past a logout, to tell whether a login in another tab is the same User.
let lastUserId: string | undefined;
let endedSessionCount = 0;
// Settles once the tab knows who logged in in another one.
let userCheck: Promise<void> = Promise.resolve();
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
  replaceSession({ status: 'authenticated', accessToken });
  tellOtherTabs({ type: obtainedBy, accessToken });
}

export function setLastUserId({ id }: { id: string }) {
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
  replaceSession(ANONYMOUS);
  markSessionEnded();
}

// Called alone when another User logs in in another tab: the token here is
// already theirs, and stays.
export function markSessionEnded() {
  endedSessionCount += 1;
  dismissAllToasts();
}

export function setUserCheck(check: Promise<void>) {
  userCheck = check;
}

// For a request whose answer only the User who sent it may hear of. Call it on
// sending, and the function it returns once the answer is in.
export function watchForSessionEnd() {
  const countAtStart = endedSessionCount;
  return async function hasSessionEnded() {
    await userCheck;
    return endedSessionCount !== countAtStart;
  };
}

listenToOtherTabs((message) => {
  if (message.type === 'loggedIn' || message.type === 'refreshed') {
    // A tab starting up has no User yet, and a refresh keeps the User.
    const shouldFollow =
      session.status === 'anonymous' ||
      (session.status === 'authenticated' && message.type === 'loggedIn');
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
  userCheck = Promise.resolve();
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
