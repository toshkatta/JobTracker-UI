import { parseRetryAfter } from '../domain/retryAfter.ts';

// Login and register are limited per client address; refresh and logout never.
export type RateLimited = {
  outcome: 'rateLimited';
  retryAfterSeconds: number | undefined;
};

export function describeRateLimit(response: Response): RateLimited {
  return {
    outcome: 'rateLimited',
    retryAfterSeconds: parseRetryAfter(response.headers.get('Retry-After')),
  };
}
