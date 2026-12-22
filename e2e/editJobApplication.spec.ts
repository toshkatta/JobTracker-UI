import { expect, test } from '@playwright/test';

import { createJobApplication } from './jobApplications.ts';
import { createUser, getAccessToken, logIn } from './session.ts';

test("a User edits a Job Application's Status and sees it updated", async ({
  page,
  request,
}) => {
  const email = await createUser({ request });
  const accessToken = await getAccessToken({ request, email });
  await createJobApplication({
    request,
    accessToken,
    company: 'Edited Co',
    status: 'INTERVIEW',
  });

  await page.goto('/login');
  await logIn({ page, email });
  const list = page.getByRole('list', { name: 'Job applications' });
  await list.getByRole('link', { name: /^Edited Co/ }).click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const modal = page.getByRole('dialog', { name: 'Edit job application' });
  await modal.getByRole('combobox', { name: 'Status' }).click();
  await modal.getByRole('option', { name: 'Offer' }).click();
  await modal.getByRole('button', { name: 'Save changes' }).click();

  await expect(
    page.getByText('Saved changes to Backend Developer at Edited Co', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole('main')).toContainText(
    'Edited CoBackend DeveloperOffer',
  );
  await page.getByRole('link', { name: 'Back to the list' }).click();
  await expect(
    list.getByRole('link', { name: /^Edited Co/ }).getByText('Offer', {
      exact: true,
    }),
  ).toBeVisible();
});
