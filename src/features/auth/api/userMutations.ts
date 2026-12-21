import { useMutation } from '@tanstack/react-query';

import { apiClient } from '@/shared/api/client.ts';
import type { Problem } from '@/shared/api/problemErrors.ts';

import type { RegisterFormValues } from '../domain/registerForm.ts';
import { describeRateLimit, type RateLimited } from './rateLimit.ts';
import { logIn } from './sessionMutations.ts';

export type RegisterOutcome =
  | { outcome: 'loggedIn' }
  | { outcome: 'emailTaken' }
  | { outcome: 'rejected'; problem: Problem }
  | RateLimited
  | { outcome: 'registeredButNotLoggedIn' }
  | { outcome: 'unreachable' }
  | { outcome: 'failed' };

export function useRegister() {
  return useMutation({ mutationFn: registerAndLogIn });
}

async function registerAndLogIn({
  email,
  password,
}: RegisterFormValues): Promise<RegisterOutcome> {
  const credentials = { email, password };
  // The request rejects only when no answer arrives at all.
  const answer = await apiClient
    .POST('/api/auth/register', { body: credentials })
    .catch(() => undefined);
  if (answer === undefined) {
    return { outcome: 'unreachable' };
  }
  const { error, response } = answer;
  if (response.status === 201) {
    return (await logIn(credentials)).outcome === 'loggedIn'
      ? { outcome: 'loggedIn' }
      : { outcome: 'registeredButNotLoggedIn' };
  }
  if (response.status === 409) {
    return { outcome: 'emailTaken' };
  }
  if (response.status === 400 && error !== undefined) {
    return { outcome: 'rejected', problem: error };
  }
  if (response.status === 429) {
    return describeRateLimit(response);
  }
  return { outcome: 'failed' };
}
