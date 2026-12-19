import { expect, test, type Page } from '@playwright/test';

import { createJobApplication } from './jobApplications.ts';
import { createUser, getAccessToken, logIn } from './session.ts';

const ONE_DAY = 24 * 60 * 60 * 1000;
// More than the list page's controls before the button.
const MAX_TABS = 20;

// Moves focus with Tab alone until it reaches `name`, as a keyboard User does.
async function tabTo({ page, name }: { page: Page; name: string }) {
  const target = page.getByRole('button', { name });
  for (let tab = 0; tab < MAX_TABS; tab += 1) {
    if (await target.evaluate((element) => element.matches(':focus'))) {
      return;
    }
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab never reached "${name}"`);
}

test('a User creates a Job Application with the keyboard and finds it first in the list', async ({
  page,
  request,
}) => {
  const email = await createUser({ request });
  const accessToken = await getAccessToken({ request, email });
  await createJobApplication({
    request,
    accessToken,
    company: 'Older Co',
    status: 'APPLIED',
    appliedOn: new Date(Date.now() - ONE_DAY),
  });
  await page.goto('/login');
  await logIn({ page, email });
  const list = page.getByRole('list', { name: 'Job applications' });
  await expect(list.getByRole('heading', { name: 'Older Co' })).toBeVisible();

  await tabTo({ page, name: 'New job application' });
  await page.keyboard.press('Enter');
  const modal = page.getByRole('dialog', { name: 'New job application' });
  await expect(modal.getByRole('textbox', { name: 'Company' })).toBeFocused();
  await page.keyboard.type('Keyboard Co');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Frontend Developer');
  // Past Status and Applied On, keeping Applied and now.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(modal.getByRole('textbox', { name: 'Salary' })).toBeFocused();
  await page.keyboard.type('60000');
  await page.keyboard.press('Enter');

  await expect(
    page.getByRole('heading', { level: 1, name: 'Keyboard Co' }),
  ).toBeVisible();
  await expect(
    page.getByText('Added Frontend Developer at Keyboard Co', { exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Back to the list' }).click();
  await expect(list.getByRole('heading').first()).toHaveText('Keyboard Co');
  await expect(list.getByRole('heading', { name: 'Older Co' })).toBeVisible();
});
