import { useRouter } from '@tanstack/react-router';
import { useEffect, useEffectEvent } from 'react';

// Calls back when a navigation starts to load another URL, so not for one the
// unsaved-changes guard refused.
export function useOnPageChange(onChange: () => void) {
  const router = useRouter();
  const reportChange = useEffectEvent(onChange);

  useEffect(
    () =>
      router.subscribe('onBeforeLoad', ({ hrefChanged }) => {
        if (hrefChanged) {
          reportChange();
        }
      }),
    [router],
  );
}
