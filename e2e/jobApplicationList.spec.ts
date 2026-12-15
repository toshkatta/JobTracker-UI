import { expect, test, type APIRequestContext } from '@playwright/test';

import { createUser, getAccessToken, logIn } from './session.ts';

async function createJobApplication({
  request,
  accessToken,
  company,
  status,
}: {
  request: APIRequestContext;
  accessToken: string;
  company: string;
  status: 'APPLIED' | 'INTERVIEW';
}) {
  const created = await request.post('/api/job-applications', {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: {
      company,
      position: 'Backend Developer',
      status,
      salary: null,
      appliedOn: new Date().toISOString(),
    },
  });
  expect(created.status()).toBe(201);
}

test('a User filters their list by a Status and finds the Job Application at it', async ({
  page,
  request,
}) => {
  const email = await createUser({ request });
  const accessToken = await getAccessToken({ request, email });
  await createJobApplication({
    request,
    accessToken,
    company: 'Interviewing Co',
    status: 'INTERVIEW',
  });
  await createJobApplication({
    request,
    accessToken,
    company: 'Applied Co',
    status: 'APPLIED',
  });

  await page.goto('/login');
  await logIn({ page, email });
  const list = page.getByRole('list', { name: 'Job applications' });
  await expect(list.getByRole('heading', { name: 'Applied Co' })).toBeVisible();

  await page.getByRole('combobox', { name: 'Status' }).click();
  await page.getByRole('option', { name: 'Interview' }).click();

  await expect(page).toHaveURL('/?status=interview');
  await expect(
    list.getByRole('heading', { name: 'Interviewing Co' }),
  ).toBeVisible();
  await expect(list.getByRole('heading', { name: 'Applied Co' })).toBeHidden();
});
