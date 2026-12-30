import { useRouterState } from '@tanstack/react-router';
import { useLayoutEffect } from 'react';

import { scrollBackOnce } from '@/shared/page/scrollPosition.ts';

// Scrolls to where "Back to the list" leads, once that view's cards are shown.
export function useScrollBackInList({ hasOwnCards }: { hasOwnCards: boolean }) {
  // Only once the navigation is over: the router ends it by scrolling to the top.
  const arrivedEntry = useRouterState({
    select: ({ location, resolvedLocation }) =>
      location.state.__TSR_key === resolvedLocation?.state.__TSR_key
        ? location.state
        : undefined,
  });
  const position = arrivedEntry?.listPosition;
  const entryKey = arrivedEntry?.__TSR_key;

  // Before the browser paints, so the top of the list never flashes by.
  useLayoutEffect(() => {
    if (hasOwnCards && position !== undefined && entryKey !== undefined) {
      scrollBackOnce({ position, entryKey });
    }
  }, [hasOwnCards, position, entryKey]);
}
