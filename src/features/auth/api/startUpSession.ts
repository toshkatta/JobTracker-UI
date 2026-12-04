import { apiClient } from '@/shared/api/client.ts';

import { clearSession, startSession } from './session.ts';

type StartUp =
  | { status: 'notStarted' }
  | { status: 'settling' | 'settled'; settled: Promise<void> };

const NOT_STARTED: StartUp = { status: 'notStarted' };

let startUp: StartUp = NOT_STARTED;

// Renews the session once when the app starts, with the refresh cookie the
// backend set at login. Every route that depends on the session waits on the
// same refresh, so a reload sends exactly one.
export function settleSession() {
  if (startUp.status === 'notStarted') {
    const settled = refreshSession().finally(() => {
      startUp = { status: 'settled', settled };
    });
    startUp = { status: 'settling', settled };
  }
  return startUp.settled;
}

// A refused or failed refresh means nobody is logged in, which is not an
// error: the User just logs in.
async function refreshSession() {
  const answer = await apiClient
    .POST('/api/auth/web/refresh')
    .catch(() => undefined);
  if (answer?.response.status === 200 && answer.data !== undefined) {
    startSession({ accessToken: answer.data.accessToken });
    return;
  }
  clearSession();
}

// Route tests start the app afresh for every route they render, and wait for
// its refresh before the next test: every test file shares this module's
// memory, as they share the page.
export function isSessionSettling() {
  return startUp.status === 'settling';
}

export function forgetSessionStartUp() {
  startUp = NOT_STARTED;
}
