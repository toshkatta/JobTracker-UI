import { expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import { holdClosing } from '@/test/animations.ts';
import { expectStaysOpen } from '@/test/modals.ts';
import { renderRoute } from '@/test/renderRoute.tsx';

async function openExampleModal() {
  const screen = await renderRoute({ url: '/style-guide' });
  const opener = screen
    .getByRole('region', { name: 'Modal' })
    .getByRole('button', { name: 'Open modal' });
  await opener.click();
  const modal = screen.getByRole('dialog', { name: 'Example modal' });
  await expect.element(modal).toBeVisible();
  return { screen, opener, modal };
}

async function openExampleForm() {
  const screen = await renderRoute({ url: '/style-guide' });
  await screen
    .getByRole('region', { name: 'Modal' })
    .getByRole('button', { name: 'Open form modal' })
    .click();
  const form = screen.getByRole('dialog', { name: 'Example form' });
  await expect.element(form).toBeVisible();
  return form;
}

// As when the focused button is disabled while its action runs.
function loseFocus() {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  expect(document.activeElement).toBe(document.body);
}

it('moves focus to its first field when it opens', async () => {
  const { modal } = await openExampleModal();

  await expect
    .element(modal.getByRole('combobox', { name: 'Size' }))
    .toHaveFocus();
});

it('closes with its close button and returns focus to the button that opened it', async () => {
  const { opener, modal } = await openExampleModal();

  await modal.getByRole('button', { name: 'Close' }).click();

  await expect.element(modal).not.toBeInTheDocument();
  await expect.element(opener).toHaveFocus();
});

it('opens a select list inside the modal, and Escape closes only the list', async () => {
  const { modal } = await openExampleModal();
  const trigger = modal.getByRole('combobox', { name: 'Size' });

  await trigger.click();
  await modal.getByRole('option', { name: 'Large' }).click();
  await expect.element(trigger).toHaveTextContent('Large');
  // A click while the list animates out is lost, and that list still shows.
  await expect.element(modal.getByRole('listbox')).not.toBeInTheDocument();
  await trigger.click();
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
  await userEvent.keyboard('{Escape}');

  await expect.element(modal.getByRole('listbox')).not.toBeInTheDocument();
  await expectStaysOpen(modal);
  await expect.element(trigger).toHaveFocus();
});

it("shows every option of a select inside the modal, uncut by the modal's edges", async () => {
  const { modal } = await openExampleModal();

  await modal.getByRole('combobox', { name: 'Size' }).click();

  for (const name of ['Small', 'Medium', 'Large']) {
    await expect
      .element(modal.getByRole('option', { name }))
      .toBeInViewport({ ratio: 1 });
  }
});

it('closes only the confirmation on top when the User presses Escape', async () => {
  const { screen, modal } = await openExampleModal();
  const discardChanges = modal.getByRole('button', {
    name: 'Discard changes',
  });
  await discardChanges.click();
  const confirmation = screen.getByRole('dialog', {
    name: 'Discard changes?',
  });
  await expect
    .element(confirmation.getByRole('button', { name: 'Keep editing' }))
    .toHaveFocus();

  await userEvent.keyboard('{Escape}');

  await expect.element(confirmation).not.toBeInTheDocument();
  await expectStaysOpen(modal);
  await expect.element(discardChanges).toHaveFocus();
});

it('closes the confirmation at once when its action needs no waiting', async () => {
  const { screen, opener, modal } = await openExampleModal();
  await modal.getByRole('button', { name: 'Discard changes' }).click();
  const confirmation = screen.getByRole('dialog', {
    name: 'Discard changes?',
  });

  await confirmation.getByRole('button', { name: 'Discard' }).click();

  await expect.element(confirmation).not.toBeInTheDocument();
  await expect.element(modal).not.toBeInTheDocument();
  await expect.element(opener).toHaveFocus();
});

it('keeps the fields under the title while a form modal closes', async () => {
  const form = await openExampleForm();
  const title = form.getByRole('heading', { name: 'Example form' });
  const field = form.getByRole('textbox', { name: 'Title' });
  const { expectClosingHeld, finishClosing } = await holdClosing(form);

  await form.getByRole('button', { name: 'Cancel' }).click();
  await expectClosingHeld();

  expect(field.element().getBoundingClientRect().left).toBeCloseTo(
    title.element().getBoundingClientRect().left,
    0,
  );
  finishClosing();
});

it('starts a new line on Enter in a multi-line field, keeping the form open', async () => {
  const form = await openExampleForm();
  const description = form.getByRole('textbox', { name: 'Description' });
  await description.click();

  await userEvent.keyboard('First{Enter}Second');

  await expect.element(description).toHaveValue('First\nSecond');
  await expect.element(form).toBeVisible();
});

it.for(['Control', 'Meta'])(
  'submits the form on %s+Enter in a multi-line field',
  async (key) => {
    const form = await openExampleForm();
    await form.getByRole('textbox', { name: 'Description' }).click();

    await userEvent.keyboard(`Notes{${key}>}{Enter}{/${key}}`);

    await expect.element(form).not.toBeInTheDocument();
  },
);

it('closes only the confirmation on top on Escape when nothing has focus', async () => {
  const { screen, modal } = await openExampleModal();
  await modal.getByRole('button', { name: 'Discard changes' }).click();
  const confirmation = screen.getByRole('dialog', { name: 'Discard changes?' });
  await expect.element(confirmation).toBeVisible();
  loseFocus();

  await userEvent.keyboard('{Escape}');

  await expect.element(confirmation).not.toBeInTheDocument();
  await expectStaysOpen(modal);
});

it('hides only a tooltip on Escape when nothing has focus', async () => {
  const { screen, modal } = await openExampleModal();
  loseFocus();
  await modal.getByRole('button', { name: 'Close' }).hover();
  const tooltip = screen.getByText('Close', { exact: true });
  await expect.element(tooltip).toBeVisible();

  await userEvent.keyboard('{Escape}');

  await expect.element(tooltip).not.toBeInTheDocument();
  await expectStaysOpen(modal);
});

it('hides only a tooltip shown by hover on Escape, and closes on the next one', async () => {
  const { screen, modal } = await openExampleModal();
  await expect
    .element(modal.getByRole('combobox', { name: 'Size' }))
    .toHaveFocus();
  await modal.getByRole('button', { name: 'Close' }).hover();
  const tooltip = screen.getByText('Close', { exact: true });
  await expect.element(tooltip).toBeVisible();

  await userEvent.keyboard('{Escape}');

  await expect.element(tooltip).not.toBeInTheDocument();
  await expectStaysOpen(modal);

  await userEvent.keyboard('{Escape}');

  await expect.element(modal).not.toBeInTheDocument();
});

it('hides only the tooltip of a button with keyboard focus on Escape', async () => {
  const { screen, modal } = await openExampleModal();
  await userEvent.tab({ shift: true });
  await expect
    .element(modal.getByRole('button', { name: 'Close' }))
    .toHaveFocus();
  const tooltip = screen.getByText('Close', { exact: true });
  await expect.element(tooltip).toBeVisible();

  await userEvent.keyboard('{Escape}');

  await expect.element(tooltip).not.toBeInTheDocument();
  await expectStaysOpen(modal);
});
