import { useState } from 'react';

type LoadState = {
  error: Error | null;
  isFetching: boolean;
};

// A query with no data clears its error when it refetches, so the error state
// keeps the one being retried until the retry settles.
export function useShownLoadError({ error, isFetching }: LoadState) {
  const [retriedError, setRetriedError] = useState<Error>();

  return {
    shownError: error ?? (isFetching ? retriedError : undefined),
    // Call as the retry starts.
    keepErrorWhileRetrying: () => {
      setRetriedError(error ?? undefined);
    },
  };
}
