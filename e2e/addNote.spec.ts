import { expect, test } from '@playwright/test';

import { openNewJobApplication } from './newJobApplication.ts';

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
