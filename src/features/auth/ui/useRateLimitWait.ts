import { useEffect, useState } from 'react';

import { formatWait } from '../domain/retryAfter.ts';

const MS_PER_SECOND = 1000;

// The wait lives in the form alone: leaving the page or reloading drops it,
// and the API's next refusal shows it again.
export function useRateLimitWait({
  showFormError,
}: {
  showFormError: (message: string) => void;
}) {
  const [waitEndsAt, setWaitEndsAt] = useState<number>();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (waitEndsAt === undefined) {
      return undefined;
    }
    const timer = setInterval(() => {
      const tickedAt = Date.now();
      setNow(tickedAt);
      if (tickedAt >= waitEndsAt) {
        setWaitEndsAt(undefined);
      }
    }, MS_PER_SECOND);
    return () => clearInterval(timer);
  }, [waitEndsAt]);

  function showRateLimit(retryAfterSeconds: number | undefined) {
    if (retryAfterSeconds === undefined) {
      showFormError('Too many attempts. Try again later.');
      return;
    }
    const startedAt = Date.now();
    setNow(startedAt);
    setWaitEndsAt(startedAt + retryAfterSeconds * MS_PER_SECOND);
  }

  const remainingSeconds =
    waitEndsAt === undefined
      ? undefined
      : Math.ceil((waitEndsAt - now) / MS_PER_SECOND);
  const waitMessage =
    remainingSeconds === undefined || remainingSeconds <= 0
      ? undefined
      : `Too many attempts. Try again in ${formatWait(remainingSeconds)}.`;

  return { waitMessage, isWaiting: waitMessage !== undefined, showRateLimit };
}
