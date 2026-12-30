import { expect } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';

import type { renderRoute } from './renderRoute.tsx';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

export function getDiscardConfirmation(screen: Screen) {
  return screen.getByRole('dialog', { name: 'Discard changes?' });
}

// A closing modal or list still shows while it animates out, so a check made at
// once passes even when it closes. This waits out twice its transition.
export async function expectStaysOpen(opened: Locator) {
  const durations = getComputedStyle(opened.element()).transitionDuration;
  const longestMs = Math.max(...durations.split(',').map(parseFloat)) * 1000;
  await new Promise((resolve) => setTimeout(resolve, 2 * longestMs));
  await expect.element(opened).toBeVisible();
}

// Call it straight after the press that starts the modal's action. The pressed
// button gets disabled and drops focus; a click in the modal would restore it.
export async function expectCannotClose(modal: Locator) {
  // With focus outside the modal, Chrome closes it on the third press.
  await userEvent.keyboard('{Escape}{Escape}{Escape}');
  await expectStaysOpen(modal);
}

// Whether a popup hides the middle of an element it opened over.
export function isDrawnOver({
  popup,
  covered,
}: {
  popup: Element;
  covered: Element;
}) {
  const { left, top, width, height } = covered.getBoundingClientRect();
  const hit = document.elementFromPoint(left + width / 2, top + height / 2);
  return popup.contains(hit);
}
