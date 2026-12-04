import { expect, it } from 'vitest';

import { http } from '@/test/http.ts';
import {
  acceptsLogin,
  ACCESS_TOKEN,
  answersCurrentUser,
  fillInLoginForm,
  problemHeaders,
  USER_EMAIL,
} from '@/test/logIn.ts';
import { renderRoute } from '@/test/renderRoute.tsx';

it('logs in and lands on home with the signed-in email in the header', async () => {
  const screen = await renderRoute({
    url: '/login',
    handlers: [acceptsLogin, answersCurrentUser],
  });

  await fillInLoginForm({ screen });
  await screen.getByRole('button', { name: 'Log in' }).click();

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(screen.router.state.location.pathname).toBe('/');
});

it('sends the login request without an Authorization header', async () => {
  const authorizationHeaders: (string | null)[] = [];
  const screen = await renderRoute({
    url: '/login',
    handlers: [
      http.post('/api/auth/web/login', ({ request, response }) => {
        authorizationHeaders.push(request.headers.get('Authorization'));
        return response(200).json({
          accessToken: ACCESS_TOKEN,
          tokenType: 'Bearer',
          expiresIn: 900,
        });
      }),
      answersCurrentUser,
    ],
  });

  await fillInLoginForm({ screen });
  await screen.getByRole('button', { name: 'Log in' }).click();

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(authorizationHeaders).toEqual([null]);
});

it('says the email or password is wrong, without saying which, when the credentials are refused', async () => {
  const screen = await renderRoute({
    url: '/login',
    handlers: [
      http.post('/api/auth/web/login', ({ response }) =>
        response(401).json(
          {
            title: 'Invalid credentials',
            status: 401,
            detail: 'Email or password is incorrect',
          },
          { headers: problemHeaders },
        ),
      ),
    ],
  });

  await fillInLoginForm({ screen });
  await screen.getByRole('button', { name: 'Log in' }).click();

  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('The email or password is incorrect.');
  await expect
    .element(screen.getByRole('textbox', { name: 'Email' }))
    .not.toHaveAttribute('aria-invalid');
  await expect
    .element(screen.getByLabelText('Password', { exact: true }))
    .not.toHaveAttribute('aria-invalid');
  expect(screen.router.state.location.pathname).toBe('/login');
});

it('shows a general message when the server fails', async () => {
  const screen = await renderRoute({
    url: '/login',
    handlers: [
      http.post('/api/auth/web/login', ({ response }) =>
        response.untyped(new Response(null, { status: 503 })),
      ),
    ],
  });

  await fillInLoginForm({ screen });
  await screen.getByRole('button', { name: 'Log in' }).click();

  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent(
      "Something went wrong and you weren't logged in. Try again in a moment.",
    );
});

it('shows a general message when the server is unreachable', async () => {
  const screen = await renderRoute({
    url: '/login',
    handlers: [
      http.post('/api/auth/web/login', ({ response }) =>
        response.untyped(Response.error()),
      ),
    ],
  });

  await fillInLoginForm({ screen });
  await screen.getByRole('button', { name: 'Log in' }).click();

  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent(
      "Something went wrong and you weren't logged in. Try again in a moment.",
    );
});

it('asks for both fields, and sends nothing, when they are empty', async () => {
  let loginRequestCount = 0;
  const screen = await renderRoute({
    url: '/login',
    handlers: [
      http.post('/api/auth/web/login', ({ response }) => {
        loginRequestCount += 1;
        return response(200).json({
          accessToken: ACCESS_TOKEN,
          tokenType: 'Bearer',
          expiresIn: 900,
        });
      }),
    ],
  });

  await screen.getByRole('button', { name: 'Log in' }).click();

  const email = screen.getByRole('textbox', { name: 'Email' });
  await expect.element(email).toHaveAccessibleDescription('Enter your email.');
  await expect.element(email).toHaveFocus();
  await expect
    .element(screen.getByLabelText('Password', { exact: true }))
    .toHaveAccessibleDescription('Enter your password.');
  expect(loginRequestCount).toBe(0);
});

it('asks for a valid email address, and sends nothing, when the email is malformed', async () => {
  const screen = await renderRoute({ url: '/login' });

  await fillInLoginForm({ screen, email: 'user@' });
  await screen.getByRole('button', { name: 'Log in' }).click();

  await expect
    .element(screen.getByRole('textbox', { name: 'Email' }))
    .toHaveAccessibleDescription('Enter a valid email address.');
});

it('disables the submit button and marks it busy while logging in', async () => {
  let allowAnswer = () => {};
  const answerAllowed = new Promise<void>((resolve) => {
    allowAnswer = resolve;
  });
  const screen = await renderRoute({
    url: '/login',
    handlers: [
      http.post('/api/auth/web/login', async ({ response }) => {
        await answerAllowed;
        return response(200).json({
          accessToken: ACCESS_TOKEN,
          tokenType: 'Bearer',
          expiresIn: 900,
        });
      }),
      answersCurrentUser,
    ],
  });

  await fillInLoginForm({ screen });
  const submit = screen.getByRole('button', { name: 'Log in' });
  await submit.click();

  await expect.element(submit).toBeDisabled();
  await expect.element(submit).toHaveAttribute('aria-busy', 'true');

  allowAnswer();

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
});
