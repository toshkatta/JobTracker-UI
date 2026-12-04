import { expect, it } from 'vitest';

import { renderRoute } from '@/test/renderRoute.tsx';

it('sends an anonymous visitor to home to the login page', async () => {
  const screen = await renderRoute({ url: '/' });

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  expect(screen.router.state.location.pathname).toBe('/login');
});
