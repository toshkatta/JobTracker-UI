import { useMutation } from '@tanstack/react-query';

import { apiClient } from '@/shared/api/client.ts';

import type { LoginFormValues } from '../domain/loginForm.ts';
import { startSession } from './session.ts';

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
