import { afterEach, beforeEach, expect, it } from 'vitest';
import { cleanup } from 'vitest-browser-react';
import { commands, userEvent } from 'vitest/browser';

import { renderRoute } from '@/test/renderRoute.tsx';

// The test page ran the index.html theme script once when it loaded. Each test
// starts from a document with no theme, so only the app can set one.
beforeEach(() => {
  delete document.documentElement.dataset.theme;
});

afterEach(async () => {
  await commands.emulateColorScheme(null);
});

// Stands in for reloading the page: the app goes away, and the new one starts
// from a document with no theme, as the index.html script would see it.
async function reloadStyleGuide() {
  await cleanup();
  delete document.documentElement.dataset.theme;
  return renderRoute({ url: '/style-guide' });
}

it('shows the style guide', async () => {
  const screen = await renderRoute({ url: '/style-guide' });

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Style guide' }))
    .toBeVisible();
});

it('starts in the dark theme when the OS prefers dark and nothing is stored', async () => {
  await commands.emulateColorScheme('dark');

  await renderRoute({ url: '/style-guide' });

  await expect.poll(() => document.documentElement.dataset.theme).toBe('dark');
});

it('starts in the light theme when the OS prefers light and nothing is stored', async () => {
  await commands.emulateColorScheme('light');

  await renderRoute({ url: '/style-guide' });

  await expect.poll(() => document.documentElement.dataset.theme).toBe('light');
});

it("switches the theme and the toggle's name when the toggle is clicked", async () => {
  await commands.emulateColorScheme('light');
  const screen = await renderRoute({ url: '/style-guide' });

  await screen.getByRole('button', { name: 'Switch to dark theme' }).click();

  await expect.poll(() => document.documentElement.dataset.theme).toBe('dark');
  await screen.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect.poll(() => document.documentElement.dataset.theme).toBe('light');
});

it('keeps the chosen theme after a reload', async () => {
  await commands.emulateColorScheme('light');
  const screen = await renderRoute({ url: '/style-guide' });
  await screen.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect.poll(() => document.documentElement.dataset.theme).toBe('dark');

  const reloaded = await reloadStyleGuide();

  await expect.poll(() => document.documentElement.dataset.theme).toBe('dark');
  await expect
    .element(reloaded.getByRole('button', { name: 'Switch to light theme' }))
    .toBeVisible();
});

it('keeps the chosen theme after the OS setting changes to the other one', async () => {
  await commands.emulateColorScheme('light');
  const screen = await renderRoute({ url: '/style-guide' });
  await screen.getByRole('button', { name: 'Switch to dark theme' }).click();
  await screen.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect.poll(() => document.documentElement.dataset.theme).toBe('light');

  await commands.emulateColorScheme('dark');
  await reloadStyleGuide();

  await expect.poll(() => document.documentElement.dataset.theme).toBe('light');
});

it('disables a loading button, marks it busy and shows its spinner without changing its width', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const demo = screen.getByRole('region', { name: 'Loading button' });
  const button = demo.getByRole('button', { name: 'Save changes' });
  await expect.element(button).toBeEnabled();
  const idleWidth = button.element().getBoundingClientRect().width;

  await demo.getByRole('checkbox', { name: 'Loading' }).click();

  await expect.element(button).toBeDisabled();
  await expect.element(button).toHaveAttribute('aria-busy', 'true');
  await expect
    .element(button.getByRole('status', { name: 'Loading' }))
    .toBeVisible();
  expect(button.element().getBoundingClientRect().width).toBe(idleWidth);
});

it('shows a delayed spinner only after its delay', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const demo = screen.getByRole('region', { name: 'Delayed spinner' });
  const spinner = demo.getByRole('status', { name: 'Loading results' });

  const startButton = demo.getByRole('button', { name: 'Start loading' });
  await expect.element(startButton).toBeVisible();

  // A plain DOM click: the real pointer round trip can outlast the delay.
  startButton
    .element()
    .dispatchEvent(new MouseEvent('click', { bubbles: true }));

  await expect.element(spinner).not.toBeInTheDocument();
  await expect.element(spinner).toBeVisible();
});

it('names an icon-only button for screen readers', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const demo = screen.getByRole('region', { name: 'Icon-only buttons' });

  await expect
    .element(demo.getByRole('button', { name: 'Close' }))
    .toBeVisible();
});

it('shows every badge tone with its label as readable text', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const demo = screen.getByRole('region', { name: 'Badges', exact: true });

  for (const label of ['Blue', 'Violet', 'Orange', 'Olive', 'Red', 'Neutral']) {
    await expect.element(demo.getByText(label, { exact: true })).toBeVisible();
  }
});

it('makes a link card one link, named by its content and reachable with Tab', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const demo = screen.getByRole('region', { name: 'Cards' });
  const link = demo.getByRole('link');

  await expect.element(link).toHaveAccessibleName(/Backend Engineer/);
  await expect.element(link).toHaveAccessibleName(/Acme/);

  await userEvent.click(demo.getByRole('heading', { name: 'Cards' }));
  await userEvent.tab();
  await expect.element(link).toHaveFocus();
});
