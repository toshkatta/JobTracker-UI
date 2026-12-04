// The one module that holds the session in the browser (ADR 0002). The access
// token lives only here, in memory, so a reload drops it.

type Session =
  { status: 'anonymous' } | { status: 'authenticated'; accessToken: string };

const ANONYMOUS: Session = { status: 'anonymous' };

let session: Session = ANONYMOUS;
const listeners = new Set<() => void>();

export function readSession() {
  return session;
}

// Calls onChange whenever the session changes. Returns the unsubscribe
// function.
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

function replaceSession(next: Session) {
  session = next;
  listeners.forEach((onChange) => {
    onChange();
  });
}

export function isLoggedIn() {
  return session.status === 'authenticated';
}
