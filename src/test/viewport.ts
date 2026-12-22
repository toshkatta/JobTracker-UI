import { onTestFinished } from 'vitest';
import { page } from 'vitest/browser';

const DEFAULT_VIEWPORT = { width: 414, height: 896 };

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
