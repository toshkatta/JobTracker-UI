import { apiClient } from '@/shared/api/client.ts';

import { whileHoldingRefreshLock } from './otherTabs.ts';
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
  return whileHoldingRefreshLock(async () => {
    // The tab that refreshed while this one waited shared its new token, and
    // its refresh spent the Refresh Token this one would have presented.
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
    startSession({ accessToken: answer.data.accessToken });
    return 'refreshed';
  }
  return 'refused';
}
