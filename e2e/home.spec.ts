import { expect, test } from '@playwright/test';

test('the home page shows what the real API answered', async ({ page }) => {
  await page.goto('/');

  await expect(
    page.getByText('The API answered with status 401.'),
  ).toBeVisible();
});
