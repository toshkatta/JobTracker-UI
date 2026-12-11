import { randomUUID } from 'node:crypto';

import { expect, type APIRequestContext, type Page } from '@playwright/test';

const PASSWORD = 'correct-horse-battery';

// A fresh User for every test, so no test depends on earlier data.
export async function createUser({ request }: { request: APIRequestContext }) {
  const email = newUserEmail();
  const registration = await request.post('/api/auth/register', {
    data: { email, password: PASSWORD },
  });
  expect(registration.status()).toBe(201);
  return email;
}

// Fills in and submits the login page, which the page must be showing.
export async function logIn({ page, email }: { page: Page; email: string }) {
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
}

// An address no User has registered yet.
export function newUserEmail() {
  return `e2e-${randomUUID()}@example.com`;
}

// Fills in and submits the register page, which the page must be showing.
export async function register({ page, email }: { page: Page; email: string }) {
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
}
