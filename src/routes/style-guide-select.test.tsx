import { expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import { renderRoute } from '@/test/renderRoute.tsx';

async function renderSelectState(state: string) {
  const screen = await renderRoute({ url: '/style-guide' });
  const group = screen
    .getByRole('region', { name: 'Select' })
    .getByRole('group', { name: state });
  await expect.element(group).toBeVisible();
  return { screen, group };
}

it('names the select by its label and shows the chosen option', async () => {
  const { group } = await renderSelectState('Filled');

  await expect
    .element(group.getByRole('combobox', { name: 'Size' }))
    .toHaveTextContent('Medium');
});

it('opens on click, and picking an option shows it and closes the list', async () => {
  const { screen, group } = await renderSelectState('Filled');
  const trigger = group.getByRole('combobox', { name: 'Size' });

  await trigger.click();
  await screen.getByRole('option', { name: 'Large' }).click();

  await expect.element(trigger).toHaveTextContent('Large');
  await expect.element(screen.getByRole('listbox')).not.toBeInTheDocument();
});

it('opens with the keyboard, jumps to a typed match and picks it with Enter', async () => {
  const { screen, group } = await renderSelectState('Filled');
  const trigger = group.getByRole('combobox', { name: 'Size' });
  await trigger.element().focus();

  await userEvent.keyboard('{ArrowDown}');
  await expect.element(screen.getByRole('listbox')).toBeVisible();
  await userEvent.keyboard('l');
  await userEvent.keyboard('{Enter}');

  await expect.element(trigger).toHaveTextContent('Large');
  await expect.element(screen.getByRole('listbox')).not.toBeInTheDocument();
  await expect.element(trigger).toHaveFocus();
});

it('opens with Space, and Escape closes only the list and keeps focus on the trigger', async () => {
  const { screen, group } = await renderSelectState('Filled');
  const trigger = group.getByRole('combobox', { name: 'Size' });
  await trigger.element().focus();

  await userEvent.keyboard(' ');
  await expect.element(screen.getByRole('listbox')).toBeVisible();
  await userEvent.keyboard('{Escape}');

  await expect.element(screen.getByRole('listbox')).not.toBeInTheDocument();
  await expect.element(trigger).toHaveFocus();
  await expect.element(trigger).toHaveTextContent('Medium');
});

it('never offers the placeholder as an option', async () => {
  const { screen, group } = await renderSelectState('Empty');
  const trigger = group.getByRole('combobox', { name: 'Size' });
  await expect.element(trigger).toHaveTextContent('Choose a size');

  await trigger.click();

  await expect
    .element(screen.getByRole('option', { name: 'Small' }))
    .toBeVisible();
  await expect
    .element(screen.getByRole('option', { name: 'Choose a size' }))
    .not.toBeInTheDocument();
});

it('opens with the selected option in view, marked selected and in its place', async () => {
  const { screen, group } = await renderSelectState('Long list');

  await group.getByRole('combobox', { name: 'Start time' }).click();

  const options = screen.getByRole('option');
  await expect.element(options.nth(9)).toHaveAccessibleName('09:00');
  await expect.element(options.nth(9)).toHaveAttribute('aria-selected', 'true');
  await expect.element(options.nth(9)).toBeInViewport();
});

it('marks the option the arrow keys reach by its highlight alone, with no outline', async () => {
  const { screen, group } = await renderSelectState('Filled');
  group.getByRole('combobox', { name: 'Size' }).element().focus();
  await userEvent.keyboard('{ArrowDown}');
  await expect
    .element(screen.getByRole('option', { name: 'Medium' }))
    .toHaveFocus();

  await userEvent.keyboard('{ArrowDown}');

  const option = screen.getByRole('option', { name: 'Large' });
  await expect.element(option).toHaveFocus();
  await expect.element(option).toHaveStyle({ outlineStyle: 'none' });
});
