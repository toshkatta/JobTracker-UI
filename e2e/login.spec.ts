import { randomUUID } from 'node:crypto';

import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from '@playwright/test';

const PASSWORD = 'correct-horse-battery';

// A fresh User for every test, so no test depends on earlier data.
async function createUser({ request }: { request: APIRequestContext }) {
  const email = `e2e-${randomUUID()}@example.com`;
  const registration = await request.post('/api/auth/register', {
    data: { email, password: PASSWORD },
  });
  expect(registration.status()).toBe(201);
  return email;
}

// Fills in and submits the login page, which the page must be showing.
async function logIn({ page, email }: { page: Page; email: string }) {
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
}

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
