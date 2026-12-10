import { apiClient } from '@/shared/api/client.ts';

import { startSession } from './session.ts';

let refreshInFlight: Promise<boolean> | undefined;

// Asks the backend for a new access token with the refresh cookie, resolving
// to whether it gave one. Each Refresh Token works once, and presenting a
// spent one is Token Reuse, which logs the User out everywhere: so every
// caller in this tab shares the refresh already in flight.
export function refreshSession() {
  refreshInFlight ??= requestRefresh().finally(() => {
    refreshInFlight = undefined;
  });
  return refreshInFlight;
}

async function requestRefresh() {
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .POST('/api/auth/web/refresh')
    .catch(() => undefined);
  if (answer?.response.status === 200 && answer.data !== undefined) {
    startSession({ accessToken: answer.data.accessToken });
    return true;
  }
  return false;
}
