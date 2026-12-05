import { apiClient } from '@/shared/api/client.ts';

import { clearSession, startSession } from './session.ts';

type StartUp =
  | { status: 'notStarted' }
  | { status: 'settling' | 'settled'; refresh: Promise<void> };

const NOT_STARTED: StartUp = { status: 'notStarted' };

let startUp: StartUp = NOT_STARTED;

// Renews the session once when the app starts, with the refresh cookie the
// backend set at login. Every route that depends on the session waits on the
// same refresh, so a reload sends exactly one.
export function settleSession() {
  if (startUp.status === 'notStarted') {
    const refresh = refreshSession().finally(() => {
      startUp = { status: 'settled', refresh };
    });
    startUp = { status: 'settling', refresh };
  }
  return startUp.refresh;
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

// Only route tests need the two below: every test file shares this module's
// memory, as they share the page. A test waits for its refresh to finish
// before the next test starts.
export function isSessionSettling() {
  return startUp.status === 'settling';
}

// Each route a test renders is an app start, with its own start-up refresh.
export function forgetSessionStartUp() {
  startUp = NOT_STARTED;
}
