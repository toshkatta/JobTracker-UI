import { expect, it } from 'vitest';
import type { Locator } from 'vitest/browser';

import { renderRoute } from '@/test/renderRoute.tsx';
import { emulateTouchScreen } from '@/test/touchScreen.ts';
import { setViewport } from '@/test/viewport.ts';

// So narrow that the line wraps with Medium's ✕ close under Orange's.
const WRAPPING_WIDTH = 280;

// The demo's line starts with Colour: Violet, Orange and Olive, then Size: Medium.
async function renderAppliedFilters() {
  const screen = await renderRoute({ url: '/style-guide' });
  return screen
    .getByRole('region', { name: 'Applied filters line' })
    .getByRole('region', { name: 'Applied filters' });
}

type Point = { x: number; y: number };

// Presses that point of the window, whatever is there.
async function pressAt({ line, point }: { line: Locator; point: Point }) {
  const { left, top } = line.element().getBoundingClientRect();
  await line.click({ position: { x: point.x - left, y: point.y - top } });
}

// Between two ✕s on neighbouring lines: the last point nearer to the upper one,
// and the first nearer to the lower one.
function getPointsBetween({
  upper,
  lower,
}: {
  upper: Locator;
  lower: Locator;
}) {
  const upperBox = upper.element().getBoundingClientRect();
  const lowerBox = lower.element().getBoundingClientRect();
  const x =
    (Math.max(upperBox.left, lowerBox.left) +
      Math.min(upperBox.right, lowerBox.right)) /
    2;
  const middle = (upperBox.bottom + lowerBox.top) / 2;
  return { nearUpper: { x, y: middle - 1 }, nearLower: { x, y: middle + 1 } };
}

it('names each group once, before its pills', async () => {
  const line = await renderAppliedFilters();
  const groups = line.getByRole('list').first().getByRole('listitem');

  await expect
    .element(groups.nth(0))
    .toHaveTextContent('Colour:VioletOrangeOlive');
  await expect.element(groups.nth(4)).toHaveTextContent('Size:Medium');
  expect(line.getByText('Colour:', { exact: true }).all()).toHaveLength(1);
  expect(line.getByText('Size:', { exact: true }).all()).toHaveLength(1);
});

it("removes a pill with its ✕, named for its value, and moves focus to the next pill's ✕", async () => {
  const line = await renderAppliedFilters();

  await line.getByRole('button', { name: 'Remove Orange' }).click();

  await expect
    .element(line.getByRole('button', { name: 'Remove Orange' }))
    .not.toBeInTheDocument();
  await expect
    .element(line.getByRole('button', { name: 'Remove Olive' }))
    .toHaveFocus();
});

it("moves focus to the previous pill's ✕ after removing the last pill", async () => {
  const line = await renderAppliedFilters();

  await line.getByRole('button', { name: 'Remove Medium' }).click();

  await expect
    .element(line.getByRole('button', { name: 'Remove Medium' }))
    .not.toBeInTheDocument();
  await expect
    .element(line.getByRole('button', { name: 'Remove Olive' }))
    .toHaveFocus();
});

it("removes a pill on a press just outside its ✕'s icon", async () => {
  const line = await renderAppliedFilters();
  const remove = line.getByRole('button', { name: 'Remove Orange' });
  await expect.element(remove).toBeVisible();
  const { left, top } = remove.element().getBoundingClientRect();

  await pressAt({ line, point: { x: left - 2, y: top - 2 } });

  await expect.element(remove).not.toBeInTheDocument();
  await expect
    .element(line.getByRole('button', { name: 'Remove Violet' }))
    .toBeVisible();
});

it.each([
  { press: 'nearUpper', removed: 'Orange', kept: 'Medium' },
  { press: 'nearLower', removed: 'Medium', kept: 'Orange' },
] as const)(
  'removes $removed, not $kept, on a press between their lines that is nearer to it on a touch screen',
  async ({ press, removed, kept }) => {
    await setViewport({ width: WRAPPING_WIDTH });
    await emulateTouchScreen();
    const line = await renderAppliedFilters();
    const upper = line.getByRole('button', { name: 'Remove Orange' });
    const lower = line.getByRole('button', { name: 'Remove Medium' });
    await expect.element(lower).toBeVisible();

    await pressAt({ line, point: getPointsBetween({ upper, lower })[press] });

    await expect
      .element(line.getByRole('button', { name: `Remove ${removed}` }))
      .not.toBeInTheDocument();
    await expect
      .element(line.getByRole('button', { name: `Remove ${kept}` }))
      .toBeVisible();
  },
);
