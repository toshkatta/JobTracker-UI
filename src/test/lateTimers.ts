import { onTestFinished } from 'vitest';

const LATE_TIMER_MS = 200;

// Makes timers without a delay run late, after the next frames, as a busy
// browser can. Sonner adds a toast in such a timer.
export function delayTimers() {
  const setTimer = window.setTimeout;
  window.setTimeout = Object.assign(
    (handler: TimerHandler, delay = 0, ...args: unknown[]) =>
      setTimer(handler, delay === 0 ? LATE_TIMER_MS : delay, ...args),
    setTimer,
  );
  onTestFinished(() => {
    window.setTimeout = setTimer;
  });
}
