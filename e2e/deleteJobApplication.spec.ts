import { expect, test } from '@playwright/test';

import { createJobApplication } from './jobApplications.ts';
import { createUser, getAccessToken, logIn } from './session.ts';

test('a User deletes a Job Application and sees it gone from the list', async ({
  page,
  request,
}) => {
  const email = await createUser({ request });
  const accessToken = await getAccessToken({ request, email });
  await createJobApplication({
    request,
    accessToken,
    company: 'Deleted Co',
    status: 'APPLIED',
  });
  await createJobApplication({
    request,
    accessToken,
    company: 'Kept Co',
    status: 'APPLIED',
  });

  await page.goto('/login');
  await logIn({ page, email });
  const list = page.getByRole('list', { name: 'Job applications' });
  await list.getByRole('link', { name: /^Deleted Co/ }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await page
    .getByRole('dialog', { name: 'Delete this job application?' })
    .getByRole('button', { name: 'Delete' })
    .click();

  await expect(
    page.getByText('Deleted Backend Developer at Deleted Co', { exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL('/');
  await expect(list.getByRole('heading', { name: 'Kept Co' })).toBeVisible();
  await expect(list.getByRole('heading', { name: 'Deleted Co' })).toBeHidden();
});
