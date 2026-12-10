// The one module that holds the session in the browser (ADR 0002). The access
// token lives only here, in memory, so a reload drops it until the start-up
// refresh renews it.

type Session =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; accessToken: string };

const LOADING: Session = { status: 'loading' };
const ANONYMOUS: Session = { status: 'anonymous' };

let session: Session = LOADING;
const listeners = new Set<() => void>();
const expiryListeners = new Set<() => void>();

export function readSession() {
  return session;
}

export function subscribeToSession(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function startSession({ accessToken }: { accessToken: string }) {
  replaceSession({ status: 'authenticated', accessToken });
}

export function clearSession() {
  replaceSession(ANONYMOUS);
}

// Ends a session that couldn't be renewed, and tells whoever sends the User
// to log in.
export function expireSession() {
  replaceSession(ANONYMOUS);
  expiryListeners.forEach((onExpiry) => {
    onExpiry();
  });
}

export function subscribeToSessionExpiry(onExpiry: () => void) {
  expiryListeners.add(onExpiry);
  return () => {
    expiryListeners.delete(onExpiry);
  };
}

// Back to the state of a freshly loaded page. Only route tests need it: every
// test file shares this module's memory, as they share the page.
export function resetSession() {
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
