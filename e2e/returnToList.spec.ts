import { expect, test } from '@playwright/test';

import { createJobApplication } from './jobApplications.ts';
import { createUser, getAccessToken, logIn } from './session.ts';

// Short enough for the last of five cards to need scrolling far down.
const PHONE = { width: 350, height: 500 };

test('"Back to the list" returns a User to the same place, and to the top once the detail page was reloaded', async ({
  page,
  request,
}) => {
  const email = await createUser({ request });
  const accessToken = await getAccessToken({ request, email });
  // One at a time: the list shows the newest first.
  for (const company of ['Fifth', 'Fourth', 'Third', 'Second', 'First']) {
    await createJobApplication({
      request,
      accessToken,
      company,
      status: 'APPLIED',
    });
  }
  await page.setViewportSize(PHONE);
  await page.goto('/login');
  await logIn({ page, email });
  const lastCard = page.getByRole('link', { name: /^Fifth/ });
  const listHeading = page.getByRole('heading', { name: 'Job applications' });
  const backLink = page.getByRole('link', { name: 'Back to the list' });
  await lastCard.scrollIntoViewIfNeeded();
  await expect(listHeading).not.toBeInViewport();
  const placeInWindow = await lastCard.boundingBox();

  await lastCard.click();
  await backLink.click();

  await expect(lastCard).toBeInViewport();
  expect(await lastCard.boundingBox()).toEqual(placeInWindow);

  await lastCard.click();
  await expect(backLink).toBeVisible();
  await page.reload();
  await backLink.click();

  await expect(lastCard).toBeVisible();
  // Any scroll to the old place would come within the next frames.
  await page.waitForTimeout(200);
  await expect(listHeading).toBeInViewport();
});
