import { refreshSession } from './refreshSession.ts';
import { clearSession } from './session.ts';

type StartUp =
  | { status: 'notStarted' }
  | { status: 'settling' | 'settled'; refresh: Promise<void> };

const NOT_STARTED: StartUp = { status: 'notStarted' };

let startUp: StartUp = NOT_STARTED;

// Every route waits on the same refresh, so a reload sends exactly one.
export function settleSession() {
  if (startUp.status === 'notStarted') {
    const refresh = settleStartUpRefresh().finally(() => {
      startUp = { status: 'settled', refresh };
    });
    startUp = { status: 'settling', refresh };
  }
  return startUp.refresh;
}

// A refused refresh means nobody is logged in, which isn't an error.
async function settleStartUpRefresh() {
  if ((await refreshSession()) !== 'refreshed') {
    clearSession();
  }
}

// Only for route tests, which share this module's memory; each test waits for
// its refresh before the next starts.
export function isSessionSettling() {
  return startUp.status === 'settling';
}

export function forgetSessionStartUp() {
  startUp = NOT_STARTED;
}
