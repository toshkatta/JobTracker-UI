import { expect, test } from '@playwright/test';

import { createUser, logIn, newUserEmail, register } from './session.ts';

test('a visitor who registers lands logged in, stays so across a reload, and after logging out a protected URL sends them to login', async ({
  page,
}) => {
  const email = newUserEmail();
  const signedIn = page.getByRole('banner').getByText(`Signed in as ${email}`);

  await page.goto('/login');
  await page.getByRole('link', { name: 'Create an account' }).click();
  await register({ page, email });

  await expect(page).toHaveURL('/');
  await expect(signedIn).toBeVisible();

  await page.reload();
  await expect(signedIn).toBeVisible();

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL('/login');
  await page.goto('/');

  await expect(page).toHaveURL('/login');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Log in' }),
  ).toBeVisible();
});

test('a User who registered through the register page can log in again later', async ({
  page,
}) => {
  const email = newUserEmail();
  const signedIn = page.getByRole('banner').getByText(`Signed in as ${email}`);
  await page.goto('/register');
  await register({ page, email });
  await expect(signedIn).toBeVisible();
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL('/login');

  await logIn({ page, email });

  await expect(page).toHaveURL('/');
  await expect(signedIn).toBeVisible();
});

test('a visitor who registers with a password of 37 × é lands logged in', async ({
  page,
}) => {
  const email = newUserEmail();
  await page.goto('/register');

  await register({ page, email, password: '\u00e9'.repeat(37) });

  await expect(page).toHaveURL('/');
  await expect(
    page.getByRole('banner').getByText(`Signed in as ${email}`),
  ).toBeVisible();
});

test('a visitor whose email is taken finds it filled in on login, also after a reload, but not after leaving by the address bar', async ({
  page,
  request,
}) => {
  const email = await createUser({ request });
  const emailField = page.getByRole('textbox', { name: 'Email' });
  await page.goto('/register');
  await register({ page, email });

  await page.getByRole('link', { name: 'Log in instead' }).click();
  await expect(page).toHaveURL('/login');
  await expect(emailField).toHaveValue(email);
  await page.reload();
  await expect(emailField).toHaveValue(email);
  await expect(page.getByLabel('Password', { exact: true })).toBeFocused();

  await page.goto('/register');
  await page.goBack();
  await expect(page).toHaveURL('/login');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Log in' }),
  ).toBeVisible();
  await expect(emailField).toHaveValue('');
});
