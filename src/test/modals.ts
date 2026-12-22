import { expect } from 'vitest';
import type { Locator } from 'vitest/browser';

import type { renderRoute } from './renderRoute.tsx';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

export function getDiscardConfirmation(screen: Screen) {
  return screen.getByRole('dialog', { name: 'Discard changes?' });
}

// A modal asked to close still shows while it animates out, so a check made
// at once passes even when it closes. This waits out twice its transition.
export async function expectStaysOpen(modal: Locator) {
  const durations = getComputedStyle(modal.element()).transitionDuration;
  const longestMs = Math.max(...durations.split(',').map(parseFloat)) * 1000;
  await new Promise((resolve) => setTimeout(resolve, 2 * longestMs));
  await expect.element(modal).toBeVisible();
}
