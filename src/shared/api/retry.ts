import { isNotFoundFailure } from './requestFailure.ts';

// TanStack Query's own default.
const MAX_RETRY_COUNT = 3;

// A record the API can't find won't appear on a retry, and its page leaves at
// once instead of after the retries' waits.
export function shouldRetryRequest(failureCount: number, error: Error) {
  return !isNotFoundFailure(error) && failureCount < MAX_RETRY_COUNT;
}
