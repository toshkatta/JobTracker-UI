import { useRouter } from '@tanstack/react-router';
import { useEffect, useEffectEvent } from 'react';

let isChangingQuietly = false;

// Calls back when a navigation starts to load another URL, so not for one the
// unsaved-changes guard refused, or one made with `changePageQuietly`.
export function useOnPageChange(onChange: () => void) {
  const router = useRouter();
  const reportChange = useEffectEvent(onChange);

  useEffect(
    () =>
      router.subscribe('onBeforeLoad', ({ hrefChanged }) => {
        if (hrefChanged && !isChangingQuietly) {
          reportChange();
        }
      }),
    [router],
  );
}

// For a change the User didn't just ask for. It isn't quiet while a form is
// guarded: the router then reports the change after `navigate` has returned.
export function changePageQuietly<Result>(navigate: () => Result) {
  isChangingQuietly = true;
  try {
    return navigate();
  } finally {
    isChangingQuietly = false;
  }
}
