import { useState } from 'react';

type LoadState = {
  // Names what is loading, such as a record's id: an error kept for one thing
  // never shows while another loads.
  loadKey: string;
  error: Error | null;
  isFetching: boolean;
};

// A query with no data clears its error when it refetches, so the error state
// keeps the one being retried until the retry, or a later load, settles.
export function useShownLoadError({ loadKey, error, isFetching }: LoadState) {
  const [retried, setRetried] = useState<{ loadKey: string; error: Error }>();
  // Right after the press, the request hasn't started and the error is unchanged:
  // not settled yet.
  const hasSettled = !isFetching && error !== retried?.error;
  if (retried !== undefined && hasSettled) {
    setRetried(undefined);
  }
  const isRetrying = isFetching && retried?.loadKey === loadKey;

  return {
    shownError: error ?? (isRetrying ? retried.error : undefined),
    // Call as the retry starts.
    keepErrorWhileRetrying: () => {
      setRetried(error === null ? undefined : { loadKey, error });
    },
  };
}
