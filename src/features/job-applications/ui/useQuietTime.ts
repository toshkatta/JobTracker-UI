import { useSyncExternalStore } from 'react';

import type { JobApplication } from '../domain/jobApplication.ts';
import { describeQuietTime } from '../domain/quietTime.ts';

// A render must not read the clock itself, and state would keep its first
// reading. React asks a store again on every render.
export function useQuietTime({
  status,
  updatedAt,
}: Pick<JobApplication, 'status' | 'updatedAt'>): string | undefined {
  return useSyncExternalStore(subscribeToNothing, () =>
    describeQuietTime({ status, updatedAt, now: new Date() }),
  );
}

// Nothing announces that time has passed, so the days change only when the card
// next renders.
function subscribeToNothing() {
  return unsubscribe;
}

function unsubscribe() {}
