import { expect, it } from 'vitest';

import { renderRoute } from '@/test/renderRoute.tsx';

// The demo's line starts with Colour: Violet, Orange and Olive, then Size: Medium.
async function renderAppliedFilters() {
  const screen = await renderRoute({ url: '/style-guide' });
  return screen
    .getByRole('region', { name: 'Applied filters line' })
    .getByRole('region', { name: 'Applied filters' });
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
