import { expect, it } from 'vitest';

import { renderRoute } from '@/test/renderRoute.tsx';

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
  { tone: 'error', message: "Couldn't save the job application. Try again." },
])('shows the $tone toast with its message', async ({ tone, message }) => {
  const { screen, demo } = await renderToasts();

  await demo.getByRole('button', { name: `Show ${tone} toast` }).click();

  await expect
    .element(screen.getByText(message, { exact: true }))
    .toBeVisible();
});

it('closes a toast with its close button', async () => {
  const { screen, demo } = await renderToasts();
  await demo.getByRole('button', { name: 'Show error toast' }).click();
  const message = screen.getByText(
    "Couldn't save the job application. Try again.",
    { exact: true },
  );
  await expect.element(message).toBeVisible();

  await screen.getByRole('button', { name: 'Close' }).click();

  await expect.element(message).not.toBeInTheDocument();
});
