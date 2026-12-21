import { expect, test } from '@playwright/test';

import { createUser, logIn } from './session.ts';

test("reloading with unsaved changes shows the browser's own prompt, and staying keeps them", async ({
  page,
  request,
}) => {
  const email = await createUser({ request });
  await page.goto('/login');
  await logIn({ page, email });
  await page.getByRole('button', { name: 'New job application' }).click();
  const company = page
    .getByRole('dialog', { name: 'New job application' })
    .getByRole('textbox', { name: 'Company' });
  await company.fill('Reload Co');
  const prompt = page.waitForEvent('dialog');

  // Never finishes once the prompt is dismissed: the page stays.
  void page.reload().catch(() => undefined);

  const dialog = await prompt;
  expect(dialog.type()).toBe('beforeunload');
  await dialog.dismiss();
  await expect(company).toHaveValue('Reload Co');
});
