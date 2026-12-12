import { onTestFinished, vi } from 'vitest';

// Fakes only the clock a countdown reads, for the rest of the test; MSW, the
// app's other waits and expect.element's polling keep real timers.
export function fakeClock() {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  return {
    advance: (ms: number) => {
      vi.advanceTimersByTime(ms);
    },
  };
}
