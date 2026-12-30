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

// Pastes over what a field holds. The text is cut from `source`, another field
// on the page, to get it on the clipboard.
export async function pasteOver({
  field,
  text,
  source,
}: {
  field: Locator;
  text: string;
  source: Locator;
}) {
  await source.fill(text);
  await source.click();
  await userEvent.keyboard(SELECT_ALL);
  await userEvent.cut();
  await field.click();
  await userEvent.keyboard(SELECT_ALL);
  await userEvent.paste();
  await expect.element(field).toHaveValue(text);
}
