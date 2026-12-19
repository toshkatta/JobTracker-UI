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
  status: 'APPLIED' | 'INTERVIEW' | 'OFFER';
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

test('a User filters their list by two Statuses and finds a Job Application at each', async ({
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
    company: 'Offering Co',
    status: 'OFFER',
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

  await page.getByRole('button', { name: 'Status', exact: true }).click();
  const popup = page.getByRole('dialog', { name: 'Status' });
  await popup.getByRole('checkbox', { name: 'Offer' }).check();
  await popup.getByRole('checkbox', { name: 'Interview' }).check();
  await popup.getByRole('button', { name: 'Apply' }).click();

  await expect(page).toHaveURL('/?status=interview,offer');
  await expect(
    list.getByRole('heading', { name: 'Interviewing Co' }),
  ).toBeVisible();
  await expect(
    list.getByRole('heading', { name: 'Offering Co' }),
  ).toBeVisible();
  await expect(list.getByRole('heading', { name: 'Applied Co' })).toBeHidden();
});
