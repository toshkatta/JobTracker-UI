import { apiClient } from '@/shared/api/client.ts';

import { startSession } from './session.ts';

// Refused: the refresh cookie is no longer valid. Unanswered: the request got
// no answer at all, so the cookie may still be good.
export type RefreshOutcome = 'refreshed' | 'refused' | 'unanswered';

let refreshInFlight: Promise<RefreshOutcome> | undefined;

// Asks the backend for a new access token with the refresh cookie. Each
// Refresh Token works once, and presenting a spent one is Token Reuse, which
// logs the User out everywhere: so every caller in this tab shares the
// refresh already in flight.
export function refreshSession() {
  refreshInFlight ??= requestRefresh().finally(() => {
    refreshInFlight = undefined;
  });
  return refreshInFlight;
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
