import {
  useIsMutating,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { apiClient } from '@/shared/api/client.ts';

import type { LoginFormValues } from '../domain/loginForm.ts';
import { parseRetryAfter } from '../domain/retryAfter.ts';
import { runUnderSessionLock } from './otherTabs.ts';
import { logOutOfSession, startSession } from './session.ts';

export type LoginOutcome =
  | { outcome: 'loggedIn' }
  | { outcome: 'invalidCredentials' }
  | RateLimited
  | { outcome: 'failed' };

// Login and register are limited per client address; refresh and logout never.
export type RateLimited = {
  outcome: 'rateLimited';
  retryAfterSeconds: number | undefined;
};

export function useLogIn() {
  return useMutation({ mutationFn: logIn });
}

export async function logIn(
  credentials: LoginFormValues,
): Promise<LoginOutcome> {
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .POST('/api/auth/web/login', { body: credentials })
    .catch(() => undefined);
  if (answer === undefined) {
    return { outcome: 'failed' };
  }
  const { data, response } = answer;
  if (response.status === 200 && data !== undefined) {
    startSession({ accessToken: data.accessToken, obtainedBy: 'loggedIn' });
    return { outcome: 'loggedIn' };
  }
  if (response.status === 401) {
    return { outcome: 'invalidCredentials' };
  }
  if (response.status === 429) {
    return rateLimited(response);
  }
  return { outcome: 'failed' };
}

export function rateLimited(response: Response): RateLimited {
  return {
    outcome: 'rateLimited',
    retryAfterSeconds: parseRetryAfter(response.headers.get('Retry-After')),
  };
}

export type LogoutOutcome = 'loggedOut' | 'failed' | 'alreadyLoggingOut';

// Shared, so every logout control shows a logout in progress.
const LOG_OUT_MUTATION_KEY = ['session', 'logOut'] as const;

export function useLogOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const isLoggingOut = useIsMutating({ mutationKey: LOG_OUT_MUTATION_KEY }) > 0;
  const { mutateAsync } = useMutation({
    mutationKey: LOG_OUT_MUTATION_KEY,
    mutationFn: async (): Promise<LogoutOutcome> => {
      // A refresh still running in another tab would finish after the
      // logout and share a token that logs every tab back in.
      if ((await runUnderSessionLock(endSessionOnServer)) === 'failed') {
        return 'failed';
      }
      await navigate({ to: '/login' });
      // After the protected pages are gone, so none refetches what's cleared.
      queryClient.clear();
      return 'loggedOut';
    },
  });

  // Asks the query client rather than isLoggingOut: a second press can land
  // before any control re-renders as disabled.
  async function logOut(): Promise<LogoutOutcome> {
    if (queryClient.isMutating({ mutationKey: LOG_OUT_MUTATION_KEY }) > 0) {
      return 'alreadyLoggingOut';
    }
    return mutateAsync();
  }

  return { logOut, isLoggingOut };
}

// Until the server has revoked the refresh cookie, the next page load would
// log the User back in, so a failed logout keeps the session.
async function endSessionOnServer(): Promise<'loggedOut' | 'failed'> {
  const answer = await apiClient
    .POST('/api/auth/web/logout')
    .catch(() => undefined);
  if (answer?.response.status !== 204) {
    return 'failed';
  }
  logOutOfSession();
  return 'loggedOut';
}
