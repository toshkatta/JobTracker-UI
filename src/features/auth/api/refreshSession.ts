import { apiClient } from '@/shared/api/client.ts';

import { runUnderSessionLock } from './otherTabs.ts';
import { readAccessToken, startSession } from './session.ts';

// Refused: the refresh cookie is no longer valid. Unanswered: the request got
// no answer at all, so the cookie may still be good.
export type RefreshOutcome = 'refreshed' | 'refused' | 'unanswered';

let refreshInFlight: Promise<RefreshOutcome> | undefined;

// Asks the backend for a new access token with the refresh cookie. Each
// Refresh Token works once, and presenting a spent one is Token Reuse, which
// logs the User out everywhere: so every caller in this tab shares the
// refresh already in flight, and only one tab refreshes at a time.
export function refreshSession() {
  refreshInFlight ??= refreshInTurn().finally(() => {
    refreshInFlight = undefined;
  });
  return refreshInFlight;
}

async function refreshInTurn(): Promise<RefreshOutcome> {
  const staleToken = readAccessToken();
  return runUnderSessionLock(async () => {
    // The tab that refreshed while this one waited shared its new token, so
    // there is nothing to refresh. The lock is what prevents Token Reuse: a
    // refresh starts only once the one before it has stored its rotated
    // cookie. So when the token arrives after the lock does (nothing orders
    // the two), the extra refresh presents a valid cookie and is harmless.
    const currentToken = readAccessToken();
    if (currentToken !== undefined && currentToken !== staleToken) {
      return 'refreshed';
    }
    return requestRefresh();
  });
}

async function requestRefresh(): Promise<RefreshOutcome> {
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .POST('/api/auth/web/refresh')
    .catch(() => undefined);
  if (answer === undefined) {
    return 'unanswered';
  }
  if (answer.response.status === 200 && answer.data !== undefined) {
    startSession({
      accessToken: answer.data.accessToken,
      obtainedBy: 'refreshed',
    });
    return 'refreshed';
  }
  return 'refused';
}
