import { randomUUID } from 'node:crypto';

import { expect, type APIRequestContext, type Page } from '@playwright/test';

const PASSWORD = 'correct-horse-battery';

export async function createUser({ request }: { request: APIRequestContext }) {
  const email = newUserEmail();
  const registration = await request.post('/api/auth/register', {
    data: { email, password: PASSWORD },
  });
  expect(registration.status()).toBe(201);
  return email;
}

// Waits for the login page first: the register page has an Email field too,
// and a fill during the navigation would land on the page being left.
export async function logIn({ page, email }: { page: Page; email: string }) {
  await expect(
    page.getByRole('heading', { level: 1, name: 'Log in' }),
  ).toBeVisible();
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
}

// A fresh User for every test, so no test depends on earlier data.
export function newUserEmail() {
  return `e2e-${randomUUID()}@example.com`;
}

// Waits for the register page first, as logIn waits for its own.
export async function register({
  page,
  email,
  password = PASSWORD,
}: {
  page: Page;
  email: string;
  password?: string;
}) {
  await expect(
    page.getByRole('heading', { level: 1, name: 'Create an account' }),
  ).toBeVisible();
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
}

// For setting up data through the API before the test drives the page.
export async function getAccessToken({
  request,
  email,
}: {
  request: APIRequestContext;
  email: string;
}): Promise<string> {
  const login = await request.post('/api/auth/login', {
    data: { email, password: PASSWORD },
  });
  expect(login.status()).toBe(200);
  const body: { accessToken: string } = await login.json();
  return body.accessToken;
}
