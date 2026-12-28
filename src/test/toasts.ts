import { expect } from 'vitest';

import type { renderRoute } from './renderRoute.tsx';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

// Long enough for an answer, and a reload it causes, to reach the page.
const TOAST_SETTLE_MS = 400;

// The toasts on screen, whether or not a modal makes them inert.
export function getToasts(screen: Screen) {
  return screen
    .getByRole('region', { name: /^Notifications/ })
    .getByRole('listitem');
}

// Waits for the toast, then long enough for a second one to join it.
export async function expectOnlyToast({
  screen,
  message,
}: {
  screen: Screen;
  message: string;
}) {
  await expect
    .element(getToasts(screen).filter({ hasText: message }))
    .toBeVisible();
  await new Promise((resolve) => setTimeout(resolve, TOAST_SETTLE_MS));
  expect(
    getToasts(screen)
      .all()
      .map((toast) => toast.element().textContent),
  ).toEqual([message]);
}

// A toast raised while a modal is open or animating out is held until it has
// gone, so a check made sooner passes with the toast still on its way.
export async function expectNoToast(screen: Screen) {
  await expect.poll(() => screen.getByRole('dialog').all()).toHaveLength(0);
  await new Promise((resolve) => setTimeout(resolve, TOAST_SETTLE_MS));
  expect(getToasts(screen).all()).toHaveLength(0);
}

// For a table of cases, some of which show none.
export async function expectToast({
  screen,
  message,
}: {
  screen: Screen;
  message: string | undefined;
}) {
  await (message === undefined
    ? expectNoToast(screen)
    : expectOnlyToast({ screen, message }));
}
