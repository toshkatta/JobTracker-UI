import type { components } from '@/shared/api/schema.d.ts';

import { http } from './http.ts';
import { problemHeaders } from './logIn.ts';

export const TOO_MANY_REQUESTS = {
  title: 'Too Many Requests',
  status: 429,
  detail:
    'Too many attempts. Wait the number of seconds in the Retry-After header, then try again.',
} satisfies components['schemas']['TooManyRequestsProblem'];

export function rateLimitHeaders(retryAfter?: string) {
  return retryAfter === undefined
    ? problemHeaders
    : { ...problemHeaders, 'Retry-After': retryAfter };
}

export function rateLimits({
  path,
  retryAfter,
}: {
  path: '/api/auth/web/login' | '/api/auth/register';
  retryAfter?: string;
}) {
  return http.post(path, ({ response }) =>
    response(429).json(TOO_MANY_REQUESTS, {
      headers: rateLimitHeaders(retryAfter),
    }),
  );
}
