import type { Locator } from 'vitest/browser';

// A real click can take longer than a short delay on a slow machine. This one
// also leaves the focus where it is, as a tap can on a touch screen.
export function clickAtOnce(target: Locator) {
  target
    .element()
    .dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true }),
    );
}
