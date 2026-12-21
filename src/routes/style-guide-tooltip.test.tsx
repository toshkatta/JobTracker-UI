import { expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { TOOLTIP_OPEN_DELAY_MS } from '@/shared/ui/TooltipProvider.tsx';
import { renderRoute } from '@/test/renderRoute.tsx';

async function renderIconOnlyButtons() {
  const screen = await renderRoute({ url: '/style-guide' });
  return screen.getByRole('region', { name: 'Icon-only buttons' });
}

// The tooltip is aria-hidden, so it is found by its text; an icon-only
// button's own label is its aria-label, which isn't text on the page.
function getTooltip(text: string) {
  return page.getByText(text, { exact: true });
}

it("shows an icon-only button's label as a tooltip on hover", async () => {
  const buttons = await renderIconOnlyButtons();

  await buttons.getByRole('button', { name: 'Add' }).hover();

  await expect.element(getTooltip('Add')).toBeVisible();
});

it("shows an icon-only button's label as a tooltip on keyboard focus", async () => {
  const buttons = await renderIconOnlyButtons();
  buttons.getByRole('button', { name: 'Show', exact: true }).element().focus();

  await userEvent.tab({ shift: true });

  await expect
    .element(buttons.getByRole('button', { name: 'Add' }))
    .toHaveFocus();
  await expect.element(getTooltip('Add')).toBeVisible();
});

it('hides the tooltip on Escape', async () => {
  const buttons = await renderIconOnlyButtons();
  await buttons.getByRole('button', { name: 'Add' }).hover();
  await expect.element(getTooltip('Add')).toBeVisible();

  await userEvent.keyboard('{Escape}');

  await expect.element(getTooltip('Add')).not.toBeInTheDocument();
});

it('hides the tooltip when the pointer leaves the button', async () => {
  const buttons = await renderIconOnlyButtons();
  const add = buttons.getByRole('button', { name: 'Add' });
  await add.hover();
  await expect.element(getTooltip('Add')).toBeVisible();

  await add.unhover();

  await expect.element(getTooltip('Add')).not.toBeInTheDocument();
});

it('shows no tooltip for a disabled icon-only button', async () => {
  const buttons = await renderIconOnlyButtons();

  await buttons.getByRole('button', { name: 'Lock' }).hover({ force: true });
  // Twice the open delay: long enough for a tooltip to have opened.
  await new Promise((resolve) =>
    setTimeout(resolve, 2 * TOOLTIP_OPEN_DELAY_MS),
  );

  await expect.element(getTooltip('Lock')).not.toBeInTheDocument();
});
