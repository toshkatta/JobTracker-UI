import { expect, it } from 'vitest';

import { http } from '@/test/http.ts';
import { renderRoute } from '@/test/renderRoute.tsx';

const answersUnauthenticated = http.get('/api/users/me', ({ response }) =>
  response(401).json(
    {
      title: 'Authentication failed',
      status: 401,
      detail: 'Missing, invalid or expired access token',
    },
    { headers: { 'Content-Type': 'application/problem+json' } },
  ),
);

it('shows the app name and what it is for on the home page', async () => {
  const screen = await renderRoute({
    url: '/',
    handlers: [answersUnauthenticated],
  });

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'JobTracker' }))
    .toBeVisible();
  await expect
    .element(screen.getByText('Track your job applications in one place.'))
    .toBeVisible();
});

it('shows the status the API answered with when it refuses the request', async () => {
  const screen = await renderRoute({
    url: '/',
    handlers: [answersUnauthenticated],
  });

  await expect
    .element(screen.getByText('The API answered with status 401.'))
    .toBeVisible();
});

it('shows who is signed in when the API answers with the user', async () => {
  const screen = await renderRoute({
    url: '/',
    handlers: [
      http.get('/api/users/me', ({ response }) =>
        response(200).json({
          id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2d',
          email: 'user@example.com',
        }),
      ),
    ],
  });

  await expect
    .element(
      screen.getByText('The API answered: signed in as user@example.com.'),
    )
    .toBeVisible();
});
