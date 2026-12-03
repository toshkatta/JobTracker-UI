import { expect, it } from 'vitest';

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
    .element(filled('Select').getByRole('combobox', { name: 'Status' }))
    .toHaveDisplayValue('Interview');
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

it('reveals and hides the password with the show password toggle', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const filled = screen
    .getByRole('region', { name: 'Password field' })
    .getByRole('group', { name: 'Filled' });
  const input = filled.getByLabelText('Password', { exact: true });
  const toggle = filled.getByRole('button', { name: 'Show password' });
  await expect.element(input).toHaveAttribute('type', 'password');
  await expect.element(toggle).toHaveAttribute('aria-pressed', 'false');

  await toggle.click();

  await expect.element(input).toHaveAttribute('type', 'text');
  await expect.element(toggle).toHaveAttribute('aria-pressed', 'true');

  await toggle.click();

  await expect.element(input).toHaveAttribute('type', 'password');
  await expect.element(toggle).toHaveAttribute('aria-pressed', 'false');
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
