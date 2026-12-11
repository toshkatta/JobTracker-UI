import { listenToOtherTabs, tellOtherTabs } from './otherTabs.ts';

// The one module that holds the session in the browser (ADR 0002). The access
// token lives only here, in memory, so a reload drops it until the start-up
// refresh renews it, or another tab shares the one it holds.

type Session =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; accessToken: string };

// What happened to the session other than the User logging in or out in this
// tab, so the User is taken to the page that follows from it.
export type SessionEvent =
  'expired' | 'loggedOutInAnotherTab' | 'loggedInInAnotherTab';

const LOADING: Session = { status: 'loading' };
const ANONYMOUS: Session = { status: 'anonymous' };

let session: Session = LOADING;
// The User this tab last had a session for, kept past a logout: a login in
// another tab is followed back to the page it was on only for the same User.
let lastUserId: string | undefined;
const listeners = new Set<() => void>();
const eventListeners = new Set<(event: SessionEvent) => void>();

export function readSession() {
  return session;
}

export function readAccessToken() {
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

// Starts the session with a token this tab obtained, and shares it: the
// Refresh Token that bought it is spent, so the other tabs need it too.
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

export function rememberUser({ id }: { id: string }) {
  lastUserId = id;
}

export function readLastUserId() {
  return lastUserId;
}

export function clearSession() {
  replaceSession(ANONYMOUS);
}

// Ends the session after its User logged out in this tab, and in every other
// tab with it: the server has revoked the refresh cookie they all share.
export function logOutOfSession() {
  replaceSession(ANONYMOUS);
  tellOtherTabs({ type: 'logout' });
}

// Ends a session that couldn't be renewed. The other tabs find out on their
// own next request, so none leaves its page before the User looks at it.
export function expireSession() {
  replaceSession(ANONYMOUS);
  announceSessionEvent('expired');
}

listenToOtherTabs((message) => {
  if (message.type === 'loggedIn' || message.type === 'refreshed') {
    // A tab still starting up has no User yet, and one whose session another
    // tab refreshed keeps the same User; the rest must find out whose
    // session they now have.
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
    replaceSession(ANONYMOUS);
    announceSessionEvent('loggedOutInAnotherTab');
  }
});

function announceSessionEvent(event: SessionEvent) {
  eventListeners.forEach((onEvent) => {
    onEvent(event);
  });
}

// Back to the state of a freshly loaded page. Only route tests need it: every
// test file shares this module's memory, as they share the page.
export function resetSession() {
  lastUserId = undefined;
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
