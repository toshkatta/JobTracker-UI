import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { apiClient } from '@/shared/api/client.ts';

import type { LoginFormValues } from '../domain/loginForm.ts';
import { clearSession, startSession } from './session.ts';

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
    startSession({ accessToken: data.accessToken });
    return 'loggedIn';
  }
  if (response.status === 401) {
    return 'invalidCredentials';
  }
  return 'failed';
}

// Ends the session on the server and in the app, then shows the plain login
// page: an explicit logout has no page to return to.
export function useLogOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: async () => {
      // The session ends here even when the request fails: the User asked to
      // leave, and the access token is gone from memory either way.
      await apiClient.POST('/api/auth/web/logout').catch(() => undefined);
      clearSession();
      await navigate({ to: '/login' });
      // Only once the protected pages are gone, so none of them refetches
      // what is cleared. Nothing of this User's may reach the next one.
      queryClient.clear();
    },
  });
}
