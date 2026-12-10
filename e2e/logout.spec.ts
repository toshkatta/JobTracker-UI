import { expect, test } from '@playwright/test';

import { createUser, logIn } from './session.ts';

test('a User who logs out lands on login, and a protected URL sends them back there', async ({
  page,
  request,
}) => {
  const email = await createUser({ request });

  await page.goto('/login');
  await logIn({ page, email });
  await expect(
    page.getByRole('banner').getByText(`Signed in as ${email}`),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL('/login');

  // A fresh page load: only a refresh cookie that survived the logout could
  // log the User back in.
  await page.goto('/');

  await expect(page).toHaveURL('/login');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Log in' }),
  ).toBeVisible();
});
