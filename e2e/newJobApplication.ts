import type { APIRequestContext, Page } from '@playwright/test';

import { createJobApplication } from './jobApplications.ts';
import { createUser, getAccessToken, logIn } from './session.ts';

// The detail page of a new User's only Job Application, with no Notes yet.
export async function openNewJobApplication({
  page,
  request,
}: {
  page: Page;
  request: APIRequestContext;
}) {
  const email = await createUser({ request });
  const accessToken = await getAccessToken({ request, email });
  await createJobApplication({
    request,
    accessToken,
    company: 'Noted Co',
    status: 'INTERVIEW',
  });
  await page.goto('/login');
  await logIn({ page, email });
  await page.getByRole('link', { name: /^Noted Co/ }).click();
}
