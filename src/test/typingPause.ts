import { onTestFinished } from 'vitest';
import type { Locator } from 'vitest/browser';

// How long after the last keystroke the list searches on its own.
export const TYPING_PAUSE_MS = 400;

// Types a search that goes out only once the test calls the returned function,
// however long the test takes to open or close something first.
export async function typeSearchAndHold({
  box,
  text,
}: {
  box: Locator;
  text: string;
}) {
  const { setTimeout, clearTimeout } = window;
  const heldTimers = new Map<number, () => void>();
  // The browser's own ids are positive.
  let nextId = -1;
  onTestFinished(() => {
    Object.assign(window, { setTimeout, clearTimeout });
  });
  Object.assign(window, {
    setTimeout: (
      run: (...args: unknown[]) => void,
      ms?: number,
      ...args: unknown[]
    ) => {
      if (ms !== TYPING_PAUSE_MS) {
        return setTimeout(run, ms, ...args);
      }
      const id = nextId;
      nextId -= 1;
      heldTimers.set(id, () => run(...args));
      return id;
    },
    clearTimeout: (id?: number) => {
      if (id === undefined || !heldTimers.delete(id)) {
        clearTimeout(id);
      }
    },
  });
  await box.fill(text);
  // Stops holding new timers: Base UI's select sets one of the same length.
  Object.assign(window, { setTimeout });
  if (heldTimers.size === 0) {
    throw new Error('Typing started no wait for the typing pause to end.');
  }
  return function endTypingPause() {
    heldTimers.forEach((run) => run());
    heldTimers.clear();
  };
}
