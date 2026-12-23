import { beforeEach, expect, it } from 'vitest';

import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  acceptsLogin,
  answersCurrentUser,
  answersRefresh,
  CURRENT_USER,
  LOGIN_ANSWER,
  logInThroughForm,
  USER_EMAIL,
} from '@/test/logIn.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { showHeaderControls } from '@/test/viewport.ts';

beforeEach(showHeaderControls);

function holdsRefresh() {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const handler = http.post('/api/auth/web/refresh', async ({ response }) => {
    await answerAllowed;
    return response(200).json(LOGIN_ANSWER);
  });
  return { handler, allowAnswer };
}

function holdsCurrentUser() {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const handler = http.get('/api/users/me', async ({ response }) => {
    await answerAllowed;
    return response(200).json(CURRENT_USER);
  });
  return { handler, allowAnswer };
}

it('sends an anonymous visitor to home to the login page', async () => {
  const screen = await renderRoute({ url: '/' });

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  expect(screen.router.state.location.pathname).toBe('/login');
  expect(screen.router.state.location.searchStr).toBe('');
});

it('lands on home after an anonymous visitor to home logs in', async () => {
  const screen = await renderRoute({
    url: '/',
    handlers: [acceptsLogin, answersCurrentUser],
  });

  await logInThroughForm({ screen });

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});

it('returns an anonymous visitor to the page they asked for, query string and all, after login', async () => {
  const screen = await renderRoute({
    url: '/?status=interview',
    handlers: [acceptsLogin, answersCurrentUser],
  });
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  expect(screen.router.state.location.pathname).toBe('/login');

  await logInThroughForm({ screen });

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/?status=interview');
});

it('lands on the requested page, logged in, when the app starts with a valid session', async () => {
  const screen = await renderRoute({
    url: '/',
    handlers: [answersRefresh, answersCurrentUser],
  });

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(screen.router.state.location.pathname).toBe('/');
});

it('shows nothing from the protected page, nor the login page, until the session is checked', async () => {
  const refresh = holdsRefresh();
  const screen = await renderRoute({
    url: '/',
    handlers: [refresh.handler, answersCurrentUser],
  });
  const banner = screen.getByRole('banner');
  const heading = screen.getByRole('heading', { level: 1 });

  // Before the spinner's delay, and again once it shows.
  expect(banner.query()).toBeNull();
  expect(heading.query()).toBeNull();
  await expect
    .element(screen.getByRole('status', { name: 'Checking your session' }))
    .toBeVisible();
  expect(banner.query()).toBeNull();
  expect(heading.query()).toBeNull();

  refresh.allowAnswer();

  await expect
    .element(banner.getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
});

it('shows the spinner only once checking the session takes longer than its delay', async () => {
  const refresh = holdsRefresh();
  const screen = await renderRoute({
    url: '/',
    handlers: [refresh.handler, answersCurrentUser],
  });
  const spinner = screen.getByRole('status', {
    name: 'Checking your session',
  });

  await expect.element(spinner).not.toBeInTheDocument();
  await expect.element(spinner).toBeVisible();

  refresh.allowAnswer();

  await expect.element(spinner).not.toBeInTheDocument();
  await expect.element(screen.getByRole('banner')).toBeVisible();
});

it('shows the spinner, and nothing from the page, while a page load waits for the signed-in User', async () => {
  const currentUser = holdsCurrentUser();
  const screen = await renderRoute({
    url: '/',
    handlers: [answersRefresh, currentUser.handler],
  });
  const banner = screen.getByRole('banner');
  const spinner = screen.getByRole('status', {
    name: 'Checking your session',
  });

  // Before the spinner's delay, and again once it shows.
  expect(banner.query()).toBeNull();
  await expect.element(spinner).toBeVisible();
  expect(banner.query()).toBeNull();

  currentUser.allowAnswer();

  await expect
    .element(banner.getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  await expect.element(spinner).not.toBeInTheDocument();
});

it('shows the error screen, with no home link, when the signed-in User fails to load on home', async () => {
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      http.get('/api/users/me', ({ response }) =>
        response.untyped(new Response(null, { status: 500 })),
      ),
    ],
  });

  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Something went wrong' }),
    )
    .toBeVisible();
  await expect
    .element(screen.getByRole('button', { name: 'Reload the page' }))
    .toBeVisible();
  expect(
    screen.getByRole('link', { name: 'Go to the home page' }).query(),
  ).toBeNull();
  expect(screen.getByRole('banner').query()).toBeNull();
});
