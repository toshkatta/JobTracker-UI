import { afterEach, beforeEach, expect, it } from 'vitest';
import { cleanup } from 'vitest-browser-react';
import { commands, userEvent } from 'vitest/browser';

import { themeScript } from '@/shared/theme/themeScript.ts';
import { renderRoute } from '@/test/renderRoute.tsx';

// The test page ran the index.html theme script once when it loaded. Each test
// starts from a document with no theme.
beforeEach(() => {
  delete document.documentElement.dataset.theme;
});

afterEach(async () => {
  await commands.emulateColorScheme(null);
});

// Stands in for loading the page: the inline script from index.html sets the
// theme on a document that has none, then the app starts.
function loadStyleGuide() {
  delete document.documentElement.dataset.theme;
  const script = document.createElement('script');
  script.textContent = themeScript;
  document.head.append(script);
  script.remove();
  return renderRoute({ url: '/style-guide' });
}

// Stands in for reloading the page: the app goes away and loads again.
async function reloadStyleGuide() {
  await cleanup();
  return loadStyleGuide();
}

it('shows the style guide', async () => {
  const screen = await renderRoute({ url: '/style-guide' });

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Style guide' }))
    .toBeVisible();
});

it('starts in the dark theme when the OS prefers dark and nothing is stored', async () => {
  await commands.emulateColorScheme('dark');

  await loadStyleGuide();

  await expect.poll(() => document.documentElement.dataset.theme).toBe('dark');
});

it('starts in the light theme when the OS prefers light and nothing is stored', async () => {
  await commands.emulateColorScheme('light');

  await loadStyleGuide();

  await expect.poll(() => document.documentElement.dataset.theme).toBe('light');
});

it("switches the theme and the toggle's name when the toggle is clicked", async () => {
  await commands.emulateColorScheme('light');
  const screen = await loadStyleGuide();

  await screen.getByRole('button', { name: 'Switch to dark theme' }).click();

  await expect.poll(() => document.documentElement.dataset.theme).toBe('dark');
  await screen.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect.poll(() => document.documentElement.dataset.theme).toBe('light');
});

it('keeps the chosen theme after a reload', async () => {
  await commands.emulateColorScheme('light');
  const screen = await loadStyleGuide();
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
  const screen = await loadStyleGuide();
  await screen.getByRole('button', { name: 'Switch to dark theme' }).click();
  await screen.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect.poll(() => document.documentElement.dataset.theme).toBe('light');

  await commands.emulateColorScheme('dark');
  await reloadStyleGuide();

  await expect.poll(() => document.documentElement.dataset.theme).toBe('light');
});

it('disables a loading button, marks it busy and shows its spinner', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const demo = screen.getByRole('region', { name: 'Loading button' });
  const button = demo.getByRole('button', { name: 'Save changes' });
  await expect.element(button).toBeEnabled();

  await demo.getByRole('checkbox', { name: 'Loading' }).click();

  await expect.element(button).toBeDisabled();
  await expect.element(button).toHaveAttribute('aria-busy', 'true');
  await expect
    .element(button.getByRole('status', { name: 'Loading' }))
    .toBeVisible();
});

it('keeps the width of every kind of button while it loads', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const demo = screen.getByRole('region', { name: 'Loading button' });
  const buttons = [
    demo.getByRole('button', { name: 'Save changes' }),
    demo.getByRole('button', { name: 'Delete' }),
    demo.getByRole('button', { name: 'Add' }),
  ];
  await expect.element(buttons[2]).toBeEnabled();
  const idleSizes = buttons.map((button) => sizeOf(button.element()));

  await demo.getByRole('checkbox', { name: 'Loading' }).click();

  await expect.element(buttons[2]).toHaveAttribute('aria-busy', 'true');
  expect(buttons.map((button) => sizeOf(button.element()))).toEqual(idleSizes);
});

function sizeOf(element: Element) {
  const { width, height } = element.getBoundingClientRect();
  return { width, height };
}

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
    .element(demo.getByRole('button', { name: 'Delete' }))
    .toBeVisible();
});

it('shows every badge tone with its label as readable text', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const demo = screen.getByRole('region', { name: 'Badges', exact: true });

  for (const label of ['Blue', 'Violet', 'Orange', 'Olive', 'Red', 'Neutral']) {
    await expect.element(demo.getByText(label, { exact: true })).toBeVisible();
  }
});

it('underlines a standalone link only while it is hovered', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const link = screen
    .getByRole('region', { name: 'Links' })
    .getByRole('link', { name: 'Back to the list' });
  const underline = () => getComputedStyle(link.element()).textDecorationLine;
  await expect.element(link).toBeVisible();
  expect(underline()).toBe('none');

  await userEvent.hover(link);

  await expect.poll(underline).toBe('underline');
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
