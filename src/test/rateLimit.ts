import type { components } from '@/shared/api/schema.d.ts';

import { problemHeaders } from './logIn.ts';

export const TOO_MANY_REQUESTS = {
  title: 'Too Many Requests',
  status: 429,
  detail:
    'Too many attempts. Wait the number of seconds in the Retry-After header, then try again.',
} satisfies components['schemas']['TooManyRequestsProblem'];

// Without a value, the header is left out.
export function rateLimitHeaders(retryAfter?: string) {
  return retryAfter === undefined
    ? problemHeaders
    : { ...problemHeaders, 'Retry-After': retryAfter };
}
