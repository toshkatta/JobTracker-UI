import {
  useIsMutating,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { apiClient } from '@/shared/api/client.ts';

import type { LoginFormValues } from '../domain/loginForm.ts';
import { runUnderSessionLock } from './otherTabs.ts';
import { logOutOfSession, startSession } from './session.ts';

export type LoginOutcome = 'loggedIn' | 'invalidCredentials' | 'failed';

export function useLogIn() {
  return useMutation({ mutationFn: logIn });
}

async function logIn(credentials: LoginFormValues): Promise<LoginOutcome> {
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .POST('/api/auth/web/login', { body: credentials })
    .catch(() => undefined);
  if (answer === undefined) {
    return 'failed';
  }
  const { data, response } = answer;
  if (response.status === 200 && data !== undefined) {
    startSession({ accessToken: data.accessToken, obtainedBy: 'loggedIn' });
    return 'loggedIn';
  }
  if (response.status === 401) {
    return 'invalidCredentials';
  }
  return 'failed';
}

export type LogoutOutcome = 'loggedOut' | 'failed' | 'alreadyLoggingOut';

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

// There is one session, so a logout in progress is shared: every logout
// control reads it through this key, wherever the logout started.
const LOG_OUT_MUTATION_KEY = ['session', 'logOut'] as const;

// Ends the session on the server and in the app, then shows the plain login
// page: an explicit logout has no page to return to.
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
      // Only once the protected pages are gone, so none of them refetches
      // what is cleared. Nothing of this User's may reach the next one.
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
