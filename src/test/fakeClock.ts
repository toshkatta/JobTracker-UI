import { onTestFinished, vi } from 'vitest';

// Fakes `Date` and intervals, starting at `now` or the real time; MSW, the app's
// other waits and expect.element's polling keep real timers.
export function fakeClock({ now }: { now?: Date } = {}) {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'], now });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  return {
    advance: (ms: number) => {
      vi.advanceTimersByTime(ms);
    },
  };
}
