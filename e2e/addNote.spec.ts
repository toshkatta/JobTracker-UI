import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from '@playwright/test';

import { createJobApplication } from './jobApplications.ts';
import { createUser, getAccessToken, logIn } from './session.ts';

async function openNewJobApplication({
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

test('a User adds a Note with a line break and sees it kept', async ({
  page,
  request,
}) => {
  await openNewJobApplication({ page, request });
  const content = page.getByRole('textbox', { name: 'New note' });
  await content.click();
  await page.keyboard.type('Bring:');
  await page.keyboard.press('Enter');
  await page.keyboard.type('- passport');

  await page.keyboard.press('ControlOrMeta+Enter');

  await expect(page.getByText('Note added', { exact: true })).toBeVisible();
  await expect(content).toHaveValue('');
  const note = page.getByRole('list', { name: 'Notes' }).getByRole('listitem');
  await expect.poll(() => note.innerText()).toContain('Bring:\n- passport');

  await page.reload();

  await expect.poll(() => note.innerText()).toContain('Bring:\n- passport');
});

test("reloading with a half-written Note shows the browser's own prompt, and staying keeps it", async ({
  page,
  request,
}) => {
  await openNewJobApplication({ page, request });
  const content = page.getByRole('textbox', { name: 'New note' });
  await content.fill('Half a thou');
  const prompt = page.waitForEvent('dialog');

  // Never finishes once the prompt is dismissed: the page stays.
  void page.reload().catch(() => undefined);

  const dialog = await prompt;
  expect(dialog.type()).toBe('beforeunload');
  await dialog.dismiss();
  await expect(content).toHaveValue('Half a thou');
});
