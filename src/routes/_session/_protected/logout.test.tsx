import { expect, it } from 'vitest';

import { http } from '@/test/http.ts';
import {
  acceptsLogout,
  answersCurrentUser,
  answersRefresh,
  fillInLoginForm,
  USER_EMAIL,
} from '@/test/logIn.ts';
import { renderRoute } from '@/test/renderRoute.tsx';

it('ends the session on the server and lands on the login page', async () => {
  let logoutRequestCount = 0;
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      http.post('/api/auth/web/logout', ({ response }) => {
        logoutRequestCount += 1;
        return response(204).empty();
      }),
    ],
  });

  await screen.getByRole('button', { name: 'Log out' }).click();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  expect(screen.router.state.location.pathname).toBe('/login');
  expect(screen.router.state.location.searchStr).toBe('');
  expect(logoutRequestCount).toBe(1);
});

it('takes the signed-in email off the screen', async () => {
  const screen = await renderRoute({
    url: '/',
    handlers: [answersRefresh, answersCurrentUser, acceptsLogout],
  });
  const signedIn = screen.getByText(`Signed in as ${USER_EMAIL}`, {
    exact: true,
  });
  await expect.element(signedIn).toBeVisible();

  await screen.getByRole('button', { name: 'Log out' }).click();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  await expect.element(signedIn).not.toBeInTheDocument();
});

it('sends the User back to login when they go back to the protected page', async () => {
  const screen = await renderRoute({
    url: '/',
    handlers: [answersRefresh, answersCurrentUser, acceptsLogout],
  });
  await screen.getByRole('button', { name: 'Log out' }).click();
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();

  const backResolved = new Promise<string>((resolve) => {
    const unsubscribe = screen.router.subscribe('onResolved', (event) => {
      unsubscribe();
      resolve(event.toLocation.pathname);
    });
  });
  screen.router.history.back();

  expect(await backResolved).toBe('/login');
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  await expect.element(screen.getByRole('banner')).not.toBeInTheDocument();
});

it("shows the next User who logs in their own email, not the previous User's", async () => {
  const nextUserEmail = 'next-user@example.com';
  const nextUserToken = 'access-token-for-next-user';
  const screen = await renderRoute({
    url: '/',
    handlers: [
      // Before answersCurrentUser, which refuses any other token. Returning
      // nothing leaves the request to the handlers after it.
      http.get('/api/users/me', ({ request, response }) =>
        request.headers.get('Authorization') === `Bearer ${nextUserToken}`
          ? response(200).json({
              id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2e',
              email: nextUserEmail,
            })
          : undefined,
      ),
      answersRefresh,
      answersCurrentUser,
      acceptsLogout,
      http.post('/api/auth/web/login', ({ response }) =>
        response(200).json({
          accessToken: nextUserToken,
          tokenType: 'Bearer',
          expiresIn: 900,
        }),
      ),
    ],
  });
  const banner = screen.getByRole('banner');
  await expect
    .element(banner.getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();

  await screen.getByRole('button', { name: 'Log out' }).click();
  await fillInLoginForm({ screen, email: nextUserEmail });
  await screen.getByRole('button', { name: 'Log in' }).click();

  await expect
    .element(banner.getByText(`Signed in as ${nextUserEmail}`))
    .toBeVisible();
});

it('disables the logout button and marks it busy while logging out', async () => {
  let allowAnswer = () => {};
  const answerAllowed = new Promise<void>((resolve) => {
    allowAnswer = resolve;
  });
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      http.post('/api/auth/web/logout', async ({ response }) => {
        await answerAllowed;
        return response(204).empty();
      }),
    ],
  });
  const logOut = screen.getByRole('button', { name: 'Log out' });

  await logOut.click();

  await expect.element(logOut).toBeDisabled();
  await expect.element(logOut).toHaveAttribute('aria-busy', 'true');

  allowAnswer();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
});

it('sends one logout request when the User presses log out twice in a row', async () => {
  let logoutRequestCount = 0;
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      http.post('/api/auth/web/logout', ({ response }) => {
        logoutRequestCount += 1;
        return response(204).empty();
      }),
    ],
  });
  const logOut = screen.getByRole('button', { name: 'Log out' });
  await expect.element(logOut).toBeEnabled();

  // Both presses land before the button re-renders as disabled.
  const press = () =>
    logOut.element().dispatchEvent(new MouseEvent('click', { bubbles: true }));
  press();
  press();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  expect(logoutRequestCount).toBe(1);
});

// A logout that never reached the server leaves the refresh cookie behind, so
// the next page load would log the User back in: they must not think they
// are logged out.
it.each([
  {
    failure: 'the server fails',
    answer: () => new Response(null, { status: 503 }),
  },
  { failure: 'the server is unreachable', answer: () => Response.error() },
])(
  'keeps the User logged in and says logging out failed when $failure',
  async ({ answer }) => {
    const screen = await renderRoute({
      url: '/',
      handlers: [
        answersRefresh,
        answersCurrentUser,
        http.post('/api/auth/web/logout', ({ response }) =>
          response.untyped(answer()),
        ),
      ],
    });
    const logOut = screen.getByRole('button', { name: 'Log out' });

    await logOut.click();

    await expect
      .element(
        screen.getByText("Couldn't log out. Try again.", { exact: true }),
      )
      .toBeVisible();
    await expect
      .element(
        screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`),
      )
      .toBeVisible();
    await expect.element(logOut).toBeEnabled();
    expect(screen.router.state.location.pathname).toBe('/');
  },
);
