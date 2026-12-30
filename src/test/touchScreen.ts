// Types `cdp()`'s session.
import type {} from '@vitest/browser-playwright';

import { onTestFinished } from 'vitest';
import { cdp } from 'vitest/browser';

// Makes the window a touch screen's until the test ends: CSS sees
// `pointer: coarse` and `hover: none`.
export async function emulateTouchScreen() {
  onTestFinished(() => setIsTouchScreen(false));
  await setIsTouchScreen(true);
}

async function setIsTouchScreen(isTouchScreen: boolean) {
  await cdp().send('Emulation.setTouchEmulationEnabled', {
    enabled: isTouchScreen,
  });
}
