import { expect, test } from '@playwright/test';

import { openNewJobApplication } from './newJobApplication.ts';

test('a User adds a Note, marks it important, edits it, sees both kept, and deletes it', async ({
  page,
  request,
}) => {
  await openNewJobApplication({ page, request });
  await page.getByRole('textbox', { name: 'New note' }).fill('Ask about pay');
  await page.getByRole('button', { name: 'Add note' }).click();
  const note = page.getByRole('list', { name: 'Notes' }).getByRole('listitem');
  await note.getByRole('button', { name: 'Mark as important' }).click();
  const unmark = note.getByRole('button', { name: 'Unmark as important' });
  await expect(unmark).toBeEnabled();

  await note.getByRole('button', { name: 'Edit note' }).click();
  const modal = page.getByRole('dialog', { name: 'Edit note' });
  await modal
    .getByRole('textbox', { name: 'Note' })
    .fill('Ask about pay and holidays');
  await modal.getByRole('button', { name: 'Save changes' }).click();

  await expect(page.getByText('Note saved', { exact: true })).toBeVisible();
  await page.reload();
  await expect(note).toContainText('Ask about pay and holidays');
  await expect(note).toContainText('updated');
  await expect(unmark).toBeVisible();

  await note.getByRole('button', { name: 'Delete note' }).click();
  await page
    .getByRole('dialog', { name: 'Delete this note?' })
    .getByRole('button', { name: 'Delete' })
    .click();

  await expect(page.getByText('Note deleted', { exact: true })).toBeVisible();
  await expect(note).toHaveCount(0);
});
