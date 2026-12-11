import { expect, it } from 'vitest';

import { answersCurrentUser, answersRefresh } from '@/test/logIn.ts';
import { renderRoute } from '@/test/renderRoute.tsx';

it('shows the home placeholder under the header once logged in', async () => {
  const screen = await renderRoute({
    url: '/',
    handlers: [answersRefresh, answersCurrentUser],
  });

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'JobTracker' }))
    .toBeVisible();
  await expect
    .element(screen.getByText('Track your job applications in one place.'))
    .toBeVisible();
});
