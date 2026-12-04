import { expect, it } from 'vitest';

import {
  acceptsLogin,
  answersCurrentUser,
  logInThroughForm,
  USER_EMAIL,
} from '@/test/logIn.ts';
import { renderRoute } from '@/test/renderRoute.tsx';

it('shows the home placeholder under the header once logged in', async () => {
  const screen = await renderRoute({
    url: '/login',
    handlers: [acceptsLogin, answersCurrentUser],
  });

  await logInThroughForm({ screen });

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'JobTracker' }))
    .toBeVisible();
  await expect
    .element(screen.getByText('Track your job applications in one place.'))
    .toBeVisible();
  await expect
    .element(screen.getByText(`The API answered: signed in as ${USER_EMAIL}.`))
    .toBeVisible();
});
