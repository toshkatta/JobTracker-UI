import { apiClient } from '@/shared/api/client.ts';

import { runUnderSessionLock } from './otherTabs.ts';
import { getAccessToken, startSession } from './session.ts';

export type RefreshOutcome = 'refreshed' | 'refused' | 'unanswered';

let refreshInFlight: Promise<RefreshOutcome> | undefined;

// Each Refresh Token works once, and presenting a spent one is Token Reuse,
// which logs the User out everywhere: callers in this tab share one refresh,
// and tabs take turns.
export function refreshSession() {
  refreshInFlight ??= refreshInTurn().finally(() => {
    refreshInFlight = undefined;
  });
  return refreshInFlight;
}

async function refreshInTurn(): Promise<RefreshOutcome> {
  const staleToken = getAccessToken();
  return runUnderSessionLock(async () => {
    // Another tab refreshed while this one waited. Nothing orders its token
    // message before the lock; if the lock wins, the extra refresh is
    // harmless, since that tab stored its rotated cookie first.
    const currentToken = getAccessToken();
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
