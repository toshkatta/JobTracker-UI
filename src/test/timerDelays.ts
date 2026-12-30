import { onTestFinished } from 'vitest';

const LATE_TIMER_MS = 200;

// How long the app keeps data no page on screen uses: TanStack Query's default.
const UNUSED_DATA_LIFE_MS = 5 * 60 * 1000;
const SHORT_UNUSED_DATA_LIFE_MS = 100;

// Makes timers without a delay run late, after the next frames, as a busy
// browser can. Sonner adds a toast in such a timer.
export function delayTimers() {
  changeTimerDelays((delay) => (delay === 0 ? LATE_TIMER_MS : delay));
}

// Drops data soon after its page has gone, as after five minutes on another.
export function forgetUnusedDataSoon() {
  changeTimerDelays((delay) =>
    delay === UNUSED_DATA_LIFE_MS ? SHORT_UNUSED_DATA_LIFE_MS : delay,
  );
}

export async function waitUntilUnusedDataIsForgotten() {
  await new Promise((resolve) =>
    setTimeout(resolve, 2 * SHORT_UNUSED_DATA_LIFE_MS),
  );
}

function changeTimerDelays(toDelay: (delay: number) => number) {
  const setTimer = window.setTimeout;
  window.setTimeout = Object.assign(
    (handler: TimerHandler, delay = 0, ...args: unknown[]) =>
      setTimer(handler, toDelay(delay), ...args),
    setTimer,
  );
  onTestFinished(() => {
    window.setTimeout = setTimer;
  });
}
