import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from '@playwright/test';

import { createJobApplication } from './jobApplications.ts';
import { createUser, getAccessToken, logIn } from './session.ts';

const TAB_CO_TITLE = 'Backend Developer at Tab Co · JobTracker';

// What Chrome shows in the tab. After going back it can differ from
// document.title, which `toHaveTitle` reads.
async function getShownTitle(page: Page) {
  const devTools = await page.context().newCDPSession(page);
  const { targetInfo } = await devTools.send('Target.getTargetInfo');
  await devTools.detach();
  return targetInfo.title;
}

async function createUserWithTabCo(request: APIRequestContext) {
  const email = await createUser({ request });
  const accessToken = await getAccessToken({ request, email });
  await createJobApplication({
    request,
    accessToken,
    company: 'Tab Co',
    status: 'APPLIED',
  });
  return email;
}

test('the browser tab has the icon and names the page, and no company after a logout', async ({
  page,
  request,
}) => {
  const email = await createUserWithTabCo(request);

  await page.goto('/login');
  await expect(page).toHaveTitle('Log in · JobTracker');
  const iconPath = await page.locator('link[rel="icon"]').getAttribute('href');
  const icon = await request.get(iconPath ?? '');
  expect(icon.headers()['content-type']).toBe('image/svg+xml');

  await logIn({ page, email });
  await expect(page).toHaveTitle('Job applications · JobTracker');

  await page.getByRole('link', { name: /^Tab Co/ }).click();
  await expect(page).toHaveTitle(TAB_CO_TITLE);

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveTitle('Log in · JobTracker');

  await page.goBack();
  await expect(page).toHaveURL(/returnPath=/);
  await expect.poll(() => getShownTitle(page)).toBe('Log in · JobTracker');
});

test("the browser tab keeps a Job Application's title while Back waits for the discard confirmation", async ({
  page,
  request,
}) => {
  const email = await createUserWithTabCo(request);
  await page.goto('/login');
  await logIn({ page, email });
  await page.getByRole('link', { name: /^Tab Co/ }).click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Edit job application' })
    .getByRole('textbox', { name: 'Company' })
    .fill('Changed Co');

  await page.goBack();

  await expect(
    page.getByRole('dialog', { name: 'Discard changes?' }),
  ).toBeVisible();
  await expect.poll(() => getShownTitle(page)).toBe(TAB_CO_TITLE);
});
