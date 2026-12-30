import { expect } from 'vitest';
import type { Locator } from 'vitest/browser';

// `content` fills the page's column or is centred in it. Something too wide takes
// the space at the page's side first, and only then makes the page scroll.
export function expectFitsWindow(content: Locator) {
  const { scrollWidth, clientWidth } = document.documentElement;
  const { left, right } = content.element().getBoundingClientRect();
  expect(scrollWidth).toBe(clientWidth);
  expect(clientWidth - right).toBeCloseTo(left);
}
