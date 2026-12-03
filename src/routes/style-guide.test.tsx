import { afterEach, beforeEach, expect, it } from 'vitest';
import { commands } from 'vitest/browser';

import { renderRoute } from '@/test/renderRoute.tsx';

// The test page ran the index.html theme script once when it loaded. Each test
// starts from a document with no theme, so only the app can set one.
beforeEach(() => {
  delete document.documentElement.dataset.theme;
});

afterEach(async () => {
  await commands.emulateColorScheme(null);
});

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
