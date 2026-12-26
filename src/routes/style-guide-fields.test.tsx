import { expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import { renderRoute } from '@/test/renderRoute.tsx';

it('names a text field by its label', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const filled = screen
    .getByRole('region', { name: 'Text field' })
    .getByRole('group', { name: 'Filled' });

  await expect
    .element(filled.getByRole('textbox', { name: 'Email' }))
    .toHaveValue('ada@example.com');
});

it('names a textarea, a select and a checkbox by their labels', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const filled = (region: string) =>
    screen
      .getByRole('region', { name: region })
      .getByRole('group', { name: 'Filled' });

  await expect
    .element(filled('Textarea').getByRole('textbox', { name: 'Description' }))
    .toBeVisible();
  await expect
    .element(filled('Select').getByRole('combobox', { name: 'Size' }))
    .toHaveTextContent('Medium');
  await expect
    .element(filled('Checkbox').getByRole('checkbox', { name: 'Important' }))
    .toBeChecked();
});

it('marks an invalid field invalid and describes it with its error', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const field = screen
    .getByRole('region', { name: 'Text field' })
    .getByRole('group', { name: 'Invalid' })
    .getByRole('textbox', { name: 'Email' });

  await expect.element(field).toHaveAttribute('aria-invalid', 'true');
  await expect
    .element(field)
    .toHaveAccessibleDescription('Enter a valid email address.');
});

it('reveals and hides the password with a toggle named for what it does', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const filled = screen
    .getByRole('region', { name: 'Password field' })
    .getByRole('group', { name: 'Filled' });
  const input = filled.getByLabelText('Password', { exact: true });
  const show = filled.getByRole('button', { name: 'Show password' });
  await expect.element(input).toHaveAttribute('type', 'password');
  await expect.element(show).not.toHaveAttribute('aria-pressed');

  await show.click();

  await expect.element(input).toHaveAttribute('type', 'text');
  const hide = filled.getByRole('button', { name: 'Hide password' });
  await expect.element(hide).not.toHaveAttribute('aria-pressed');

  await hide.click();

  await expect.element(input).toHaveAttribute('type', 'password');
  await expect
    .element(filled.getByRole('button', { name: 'Show password' }))
    .toBeVisible();
});

it('describes a field with its hint', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const field = screen
    .getByRole('region', { name: 'Text field' })
    .getByRole('group', { name: 'With hint' })
    .getByRole('textbox', { name: 'Email' });

  await expect
    .element(field)
    .toHaveAccessibleDescription('We only use it to sign you in.');
  await expect.element(field).not.toHaveAttribute('aria-invalid');
});

it('focuses a text field from a click on its label', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const filled = screen
    .getByRole('region', { name: 'Text field' })
    .getByRole('group', { name: 'Filled' });

  await filled.getByText('Email', { exact: true }).click();

  await expect
    .element(filled.getByRole('textbox', { name: 'Email' }))
    .toHaveFocus();
});

it('opens a select from a click on its label', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const filled = screen
    .getByRole('region', { name: 'Select' })
    .getByRole('group', { name: 'Filled' });

  await filled.getByText('Size', { exact: true }).click();

  await expect.element(screen.getByRole('listbox')).toBeVisible();
});

it('opens the calendar from a click on the icon in a date-time field', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const filled = screen
    .getByRole('region', { name: 'Date-time field' })
    .getByRole('group', { name: 'Filled' });
  const field = filled.getByRole('textbox', { name: 'Applied On' });

  await expect.element(field).toBeVisible();
  const icon = filled.element().querySelector('svg');
  const iconBox = icon?.getBoundingClientRect() ?? expect.fail('no icon');
  const fieldBox = field.element().getBoundingClientRect();

  await userEvent.click(field, {
    position: {
      x: iconBox.x + iconBox.width / 2 - fieldBox.x,
      y: iconBox.y + iconBox.height / 2 - fieldBox.y,
    },
  });

  await expect
    .element(filled.getByRole('listbox', { name: 'Time' }))
    .toBeVisible();
});

it('opens a multi-select from a click on its label', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const oneChosen = screen
    .getByRole('region', { name: 'Multi-select' })
    .getByRole('group', { name: 'One chosen' });

  await oneChosen.getByText('Size', { exact: true }).click();

  await expect
    .element(screen.getByRole('dialog', { name: 'Size' }))
    .toBeVisible();
});

it('does nothing on a click in the empty space beside a label', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const filled = screen
    .getByRole('region', { name: 'Select' })
    .getByRole('group', { name: 'Filled' });
  const trigger = filled.getByRole('combobox', { name: 'Size' });
  const field = trigger.element().parentElement;
  if (field === null) {
    throw new Error('The select has no field around it');
  }

  // The label's row, at the far end from its text.
  await userEvent.click(field, {
    position: { x: field.clientWidth - 2, y: 2 },
  });

  await expect.element(trigger).not.toHaveFocus();
  expect(screen.getByRole('listbox').all()).toHaveLength(0);
});

it('closes a select and a multi-select on a second click on its label', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const selectLabel = screen
    .getByRole('region', { name: 'Select' })
    .getByRole('group', { name: 'Filled' })
    .getByText('Size', { exact: true });
  const multiSelectLabel = screen
    .getByRole('region', { name: 'Multi-select' })
    .getByRole('group', { name: 'One chosen' })
    .getByText('Size', { exact: true });

  await selectLabel.click();
  await expect.element(screen.getByRole('listbox')).toBeVisible();
  await selectLabel.click({ force: true });
  await expect.element(screen.getByRole('listbox')).not.toBeInTheDocument();

  await multiSelectLabel.click();
  const popup = screen.getByRole('dialog', { name: 'Size' });
  await expect.element(popup).toBeVisible();
  await multiSelectLabel.click({ force: true });
  await expect.element(popup).not.toBeInTheDocument();
});
