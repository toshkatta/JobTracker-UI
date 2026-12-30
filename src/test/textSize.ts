// Types `cdp()`'s session.
import type {} from '@vitest/browser-playwright';

import { onTestFinished } from 'vitest';
import { cdp } from 'vitest/browser';

const DEFAULT_TEXT_SIZE = 16;

// Sets the browser's own text size, in pixels, until the test ends. Media
// queries in rem follow it, unlike a font size on the root element.
export async function setBrowserTextSize(size: number) {
  onTestFinished(() => sendTextSize(DEFAULT_TEXT_SIZE));
  await sendTextSize(size);
}

async function sendTextSize(size: number) {
  await cdp().send('Page.setFontSizes', { fontSizes: { standard: size } });
}
