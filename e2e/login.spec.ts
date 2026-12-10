import { expect, test } from '@playwright/test';

import { createUser, logIn } from './session.ts';

test('a User created through the API logs in and sees their email in the header', async ({
  page,
  request,
}) => {
  const email = await createUser({ request });

  await page.goto('/');
  await expect(page).toHaveURL('/login');
  await logIn({ page, email });

  await expect(page).toHaveURL('/');
  await expect(
    page.getByRole('banner').getByText(`Signed in as ${email}`),
  ).toBeVisible();
});

test('a logged-in User stays logged in after reloading the page', async ({
  page,
  request,
}) => {
  const email = await createUser({ request });
  const signedIn = page.getByRole('banner').getByText(`Signed in as ${email}`);

  await page.goto('/login');
  await logIn({ page, email });
  await expect(signedIn).toBeVisible();

  await page.reload();

  await expect(page).toHaveURL('/');
  await expect(signedIn).toBeVisible();
});
