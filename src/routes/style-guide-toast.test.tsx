import { expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import { renderRoute } from '@/test/renderRoute.tsx';

const ERROR_MESSAGE = "Couldn't save the job application. Try again.";

async function renderToasts() {
  const screen = await renderRoute({ url: '/style-guide' });
  return {
    screen,
    demo: screen.getByRole('region', { name: 'Toast' }),
  };
}

it.each([
  { tone: 'success', message: 'Job application saved' },
  { tone: 'info', message: 'Your session expired. Log in again.' },
  { tone: 'error', message: ERROR_MESSAGE },
])(
  "shows the $tone toast with its message, in the page's font",
  async ({ tone, message }) => {
    const { screen, demo } = await renderToasts();

    await demo.getByRole('button', { name: `Show ${tone} toast` }).click();

    const text = screen.getByText(message, { exact: true });
    await expect.element(text).toBeVisible();
    await expect
      .element(text)
      .toHaveStyle({ fontFamily: getComputedStyle(document.body).fontFamily });
  },
);

it('closes a toast with its close button', async () => {
  const { screen, demo } = await renderToasts();
  await demo.getByRole('button', { name: 'Show error toast' }).click();
  const message = screen.getByText(ERROR_MESSAGE, { exact: true });
  await expect.element(message).toBeVisible();

  await screen.getByRole('button', { name: 'Close' }).click();

  await expect.element(message).not.toBeInTheDocument();
});

it('outlines a toast the keyboard reaches', async () => {
  const { screen, demo } = await renderToasts();
  await demo.getByRole('button', { name: 'Show error toast' }).click();
  const toast = screen.getByRole('listitem').filter({
    hasText: ERROR_MESSAGE,
  });
  await expect.element(toast).toBeVisible();

  // Sonner's shortcut to its list of toasts.
  await userEvent.keyboard('{Alt>}t{/Alt}');
  await userEvent.tab();

  await expect.element(toast).toHaveFocus();
  await expect.element(toast).not.toHaveStyle({ outlineStyle: 'none' });
});
