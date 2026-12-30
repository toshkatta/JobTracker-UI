import { expect } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';

const SELECT_ALL = '{Control>}a{/Control}';

// Types over what a field holds, key by key; `fill` changes it all at once.
export async function typeOver({
  field,
  text,
}: {
  field: Locator;
  text: string;
}) {
  await field.click();
  await userEvent.keyboard(SELECT_ALL);
  await userEvent.keyboard(text);
  await expect.element(field).toHaveValue(text);
}

// Changes the text in one go, as a paste does, but fires no paste event. The
// real clipboard is shared by test files running at the same time.
export async function pasteOver({
  field,
  text,
}: {
  field: Locator;
  text: string;
}) {
  await field.click();
  await field.fill(text);
  await expect.element(field).toHaveValue(text);
}
