import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

test('a User created through the API logs in and sees their email in the header', async ({
  page,
  request,
}) => {
  // A fresh User for every run, so the test never depends on earlier data.
  const email = `e2e-${randomUUID()}@example.com`;
  const password = 'correct-horse-battery';
  const registration = await request.post('/api/auth/register', {
    data: { email, password },
  });
  expect(registration.status()).toBe(201);

  await page.goto('/');
  await expect(page).toHaveURL('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page).toHaveURL('/');
  await expect(
    page.getByRole('banner').getByText(`Signed in as ${email}`),
  ).toBeVisible();
});
