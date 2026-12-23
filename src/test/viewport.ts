import { onTestFinished } from 'vitest';
import { page } from 'vitest/browser';

const DEFAULT_VIEWPORT = { width: 414, height: 896 };

// The narrowest window whose header shows its controls rather than the menu.
export const HEADER_CONTROLS_WIDTH = 768;

// Resizes the window until the test ends; a side left out takes its default.
export async function setViewport({
  width = DEFAULT_VIEWPORT.width,
  height = DEFAULT_VIEWPORT.height,
}: {
  width?: number;
  height?: number;
}) {
  onTestFinished(() =>
    page.viewport(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height),
  );
  await page.viewport(width, height);
}

// For `beforeEach`, in a file whose tests use the header's own controls.
export function showHeaderControls() {
  return setViewport({ width: HEADER_CONTROLS_WIDTH });
}
