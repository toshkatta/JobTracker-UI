import { describe, expect, it } from 'vitest';

import { createRequestFailure } from './requestFailure.ts';
import { shouldRetryRequest } from './retry.ts';

const failed = createRequestFailure({
  reason: 'failed',
  description: 'The request failed with status 500',
});

const notFound = createRequestFailure({
  reason: 'notFound',
  description: 'Job application 1 was not found',
});

describe('shouldRetryRequest', () => {
  it('retries a failed request up to 3 times, as TanStack Query does by default', () => {
    expect(shouldRetryRequest(0, failed)).toBe(true);
    expect(shouldRetryRequest(2, failed)).toBe(true);
    expect(shouldRetryRequest(3, failed)).toBe(false);
  });

  it('never retries a request for a record the API says does not exist', () => {
    expect(shouldRetryRequest(0, notFound)).toBe(false);
  });
});
