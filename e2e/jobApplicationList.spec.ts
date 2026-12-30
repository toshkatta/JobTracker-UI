import { expect, test } from '@playwright/test';

import { createJobApplication } from './jobApplications.ts';
import { createUser, getAccessToken, logIn } from './session.ts';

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

test("a User searches for part of a company's name and finds that Job Application", async ({
  page,
  request,
}) => {
  const email = await createUser({ request });
  const accessToken = await getAccessToken({ request, email });
  await createJobApplication({
    request,
    accessToken,
    company: 'Globex Corporation',
    status: 'APPLIED',
  });
  await createJobApplication({
    request,
    accessToken,
    company: 'Initech',
    status: 'APPLIED',
  });

  await page.goto('/login');
  await logIn({ page, email });
  const list = page.getByRole('list', { name: 'Job applications' });
  await expect(list.getByRole('heading', { name: 'Initech' })).toBeVisible();

  await page.getByRole('textbox', { name: 'Search' }).fill('bex corp');
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL('/?q=bex+corp');
  await expect(list.getByRole('heading', { name: 'Initech' })).toBeHidden();
  await expect(
    list.getByRole('heading', { name: 'Globex Corporation' }),
  ).toBeVisible();
});

test('a User filters their list by when they applied and finds the Job Application inside the range', async ({
  page,
  request,
}) => {
  const email = await createUser({ request });
  const accessToken = await getAccessToken({ request, email });
  // Thirty seconds into the range's last minute, which is included whole.
  await createJobApplication({
    request,
    accessToken,
    company: 'Inside Co',
    status: 'APPLIED',
    appliedOn: new Date(2026, 10, 10, 17, 0, 30),
  });
  await createJobApplication({
    request,
    accessToken,
    company: 'Later Co',
    status: 'APPLIED',
    appliedOn: new Date(2026, 10, 10, 17, 1),
  });

  await page.goto('/login');
  await logIn({ page, email });
  const list = page.getByRole('list', { name: 'Job applications' });
  await expect(list.getByRole('heading', { name: 'Later Co' })).toBeVisible();

  await page.getByRole('button', { name: 'More filters' }).click();
  const modal = page.getByRole('dialog', { name: 'Filters' });
  const appliedOn = modal.getByRole('group', { name: 'Applied On' });
  await appliedOn
    .getByRole('textbox', { name: 'From' })
    .fill('1 Nov 2026, 09:00');
  await appliedOn
    .getByRole('textbox', { name: 'To' })
    .fill('10 Nov 2026, 17:00');
  await modal.getByRole('button', { name: 'Apply' }).click();

  await expect(
    page.getByText('1 Nov 2026, 09:00 – 10 Nov 2026, 17:00', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(list.getByRole('heading', { name: 'Later Co' })).toBeHidden();
  await expect(list.getByRole('heading', { name: 'Inside Co' })).toBeVisible();
});
