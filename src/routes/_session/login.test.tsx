import { beforeEach, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import { SPINNER_DELAY_MS } from '@/shared/ui/Spinner.tsx';
import { fakeClock } from '@/test/fakeClock.ts';
import { waitTwoFrames } from '@/test/frames.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  acceptsLogin,
  answersCurrentUser,
  answersRefresh,
  fillInLoginForm,
  LOGIN_ANSWER,
  logInThroughForm,
  problemHeaders,
  REFRESH_REFUSAL,
  refusesLogin,
  USER_EMAIL,
  USER_PASSWORD,
} from '@/test/logIn.ts';
import {
  isAnyoneWaitingForSessionLock,
  openOtherTab,
} from '@/test/otherTab.ts';
import { rateLimits } from '@/test/rateLimit.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { showHeaderControls } from '@/test/viewport.ts';

beforeEach(showHeaderControls);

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

it('sends auth requests without an Authorization header, even while logged in', async () => {
  const authorizationHeaders: (string | null)[] = [];
  function recordAuthorizationHeader({ request }: { request: Request }) {
    authorizationHeaders.push(request.headers.get('Authorization'));
  }
  const screen = await renderRoute({
    url: '/login',
    handlers: [
      http.post('/api/auth/web/refresh', ({ request, response }) => {
        recordAuthorizationHeader({ request });
        return response(401).json(REFRESH_REFUSAL, {
          headers: problemHeaders,
        });
      }),
      http.post('/api/auth/web/login', ({ request, response }) => {
        recordAuthorizationHeader({ request });
        return response(200).json(LOGIN_ANSWER);
      }),
      answersCurrentUser,
    ],
  });

  await logInThroughForm({ screen });
  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  // The app starts again with the access token from the login in memory, so
  // its start-up refresh is an auth request sent while logged in.
  await renderRoute({ url: '/' });
  await expect.poll(() => authorizationHeaders).toHaveLength(3);

  expect(authorizationHeaders).toEqual([null, null, null]);
});

it('sends a logged-in User who opens the login page to home', async () => {
  const screen = await renderRoute({
    url: '/login',
    handlers: [answersRefresh, answersCurrentUser],
  });

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(screen.router.state.location.pathname).toBe('/');
});

it('says the email or password is wrong, without saying which, when the credentials are refused', async () => {
  const screen = await renderRoute({
    url: '/login',
    handlers: [refusesLogin],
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

it('replaces the refused password with what the User types next, after a press of the button', async () => {
  const screen = await renderRoute({
    url: '/login',
    handlers: [refusesLogin],
  });
  const password = screen.getByLabelText('Password', { exact: true });

  await logInThroughForm({ screen });
  await expect.element(screen.getByRole('alert')).toBeVisible();
  await expect.element(password).toHaveFocus();
  await userEvent.keyboard('another-try');

  await expect.element(password).toHaveValue('another-try');
  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('The email or password is incorrect.');
});

it('moves the focus to the password after a refused login sent with Enter from the email field', async () => {
  const screen = await renderRoute({
    url: '/login',
    handlers: [refusesLogin],
  });

  await fillInLoginForm({ screen });
  await screen.getByRole('textbox', { name: 'Email' }).click();
  await userEvent.keyboard('{Enter}');

  await expect
    .element(screen.getByLabelText('Password', { exact: true }))
    .toHaveFocus();
});

it('selects the refused password when the User left the window and came back meanwhile', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderRoute({
    url: '/login',
    handlers: [
      http.post('/api/auth/web/login', async () => {
        await answerAllowed;
        return undefined;
      }),
      refusesLogin,
    ],
  });
  const password = screen.getByLabelText('Password', { exact: true });
  await fillInLoginForm({ screen });
  await password.click();
  await userEvent.keyboard('{Enter}');
  await expect
    .element(screen.getByRole('button', { name: 'Log in' }))
    .toHaveAttribute('aria-busy', 'true');

  // What the browser fires on the focused field once the window is back.
  password
    .element()
    .dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  allowAnswer();
  await expect.element(screen.getByRole('alert')).toBeVisible();
  await userEvent.keyboard('another-try');

  await expect.element(password).toHaveValue('another-try');
});

it('leaves the focus in the field the User moved to before the login was refused', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderRoute({
    url: '/login',
    handlers: [
      http.post('/api/auth/web/login', async () => {
        await answerAllowed;
        return undefined;
      }),
      refusesLogin,
    ],
  });
  const email = screen.getByRole('textbox', { name: 'Email' });
  await logInThroughForm({ screen });

  await email.click();
  allowAnswer();

  const logIn = screen.getByRole('button', { name: 'Log in' });
  await expect.element(screen.getByRole('alert')).toBeVisible();
  await expect.element(logIn).not.toHaveAttribute('aria-busy');
  await waitTwoFrames();
  await expect.element(email).toHaveFocus();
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

it("says the server can't be reached, keeping what was typed, when no answer arrives", async () => {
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
    .toHaveTextContent("Can't reach the server. Check your connection.");
  await expect
    .element(screen.getByRole('textbox', { name: 'Email' }))
    .toHaveValue(USER_EMAIL);
  await expect
    .element(screen.getByLabelText('Password', { exact: true }))
    .toHaveValue(USER_PASSWORD);
});

it('says how long to wait, keeping what was typed, and disables the button when logins are rate-limited', async () => {
  const screen = await renderRoute({
    url: '/login',
    handlers: [rateLimits({ path: '/api/auth/web/login', retryAfter: '42' })],
  });

  await fillInLoginForm({ screen });
  await screen.getByRole('button', { name: 'Log in' }).click();

  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('Too many attempts. Try again in 42 seconds.');
  await expect
    .element(screen.getByRole('button', { name: 'Log in' }))
    .toBeDisabled();
  // Announced with the message when it appears, not again on every tick.
  await expect
    .element(screen.getByRole('alert').getByText('42 seconds', { exact: true }))
    .toHaveAttribute('aria-live', 'off');
  await expect
    .element(screen.getByRole('textbox', { name: 'Email' }))
    .toHaveValue(USER_EMAIL);
  await expect
    .element(screen.getByLabelText('Password', { exact: true }))
    .toHaveValue(USER_PASSWORD);
});

it('counts the wait down and enables the button again when it ends', async () => {
  const clock = fakeClock();
  const screen = await renderRoute({
    url: '/login',
    handlers: [rateLimits({ path: '/api/auth/web/login', retryAfter: '61' })],
  });

  await fillInLoginForm({ screen });
  await screen.getByRole('button', { name: 'Log in' }).click();
  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('Too many attempts. Try again in 2 minutes.');

  clock.advance(2000);
  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('Too many attempts. Try again in 59 seconds.');

  clock.advance(59_000);
  await expect.element(screen.getByRole('alert')).not.toBeInTheDocument();
  await expect
    .element(screen.getByRole('button', { name: 'Log in' }))
    .toBeEnabled();
});

it('leaves the focus on no element when a rate limit keeps the button disabled after loading, also once the wait has ended', async () => {
  const clock = fakeClock();
  const screen = await renderRoute({
    url: '/login',
    handlers: [rateLimits({ path: '/api/auth/web/login', retryAfter: '61' })],
  });
  await fillInLoginForm({ screen });
  const logIn = screen.getByRole('button', { name: 'Log in' });
  await logIn.click();
  await expect.element(screen.getByRole('alert')).toBeVisible();
  await expect.element(logIn).not.toHaveAttribute('aria-busy');

  clock.advance(61_000);

  await expect.element(logIn).toBeEnabled();
  await waitTwoFrames();
  expect(document.activeElement).toBe(document.body);
});

it('says to try again later, with the button enabled, when a rate-limited login gives no wait', async () => {
  const screen = await renderRoute({
    url: '/login',
    handlers: [rateLimits({ path: '/api/auth/web/login' })],
  });

  await fillInLoginForm({ screen });
  await screen.getByRole('button', { name: 'Log in' }).click();

  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('Too many attempts. Try again later.');
  await expect
    .element(screen.getByRole('button', { name: 'Log in' }))
    .toBeEnabled();
});

it('asks for both fields, and sends nothing, when they are empty', async () => {
  let loginRequestCount = 0;
  const screen = await renderRoute({
    url: '/login',
    handlers: [
      http.post('/api/auth/web/login', ({ response }) => {
        loginRequestCount += 1;
        return response(200).json(LOGIN_ANSWER);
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
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderRoute({
    url: '/login',
    handlers: [
      http.post('/api/auth/web/login', async ({ response }) => {
        await answerAllowed;
        return response(200).json(LOGIN_ANSWER);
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

it('stays on login, busy, until the signed-in User is known', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let isCurrentUserRequested = false;
  const screen = await renderRoute({
    url: '/login',
    handlers: [
      acceptsLogin,
      http.get('/api/users/me', async ({ response }) => {
        isCurrentUserRequested = true;
        await answerAllowed;
        return response(200).json({
          id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2d',
          email: USER_EMAIL,
        });
      }),
    ],
  });

  await logInThroughForm({ screen });
  await expect.poll(() => isCurrentUserRequested).toBe(true);

  // Twice the spinner's delay: long enough for a spinner page to replace login.
  await new Promise((resolve) => setTimeout(resolve, 2 * SPINNER_DELAY_MS));

  await expect
    .element(screen.getByRole('button', { name: 'Log in' }))
    .toHaveAttribute('aria-busy', 'true');
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  await expect.element(screen.getByRole('banner')).not.toBeInTheDocument();

  allowAnswer();

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(screen.router.state.location.pathname).toBe('/');
});

it.each(['https://evil.example/', '//evil.example/'])(
  'lands on home, not on another website, when the return path is %s',
  async (returnPath) => {
    const screen = await renderRoute({
      url: `/login?returnPath=${encodeURIComponent(returnPath)}`,
      handlers: [acceptsLogin, answersCurrentUser],
    });

    await logInThroughForm({ screen });

    await expect
      .element(
        screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`),
      )
      .toBeVisible();
    expect(screen.router.state.location.href).toBe('/');
  },
);

// A refresh finishing after the login would share the last User's token.
it('waits for a refresh or a logout in another tab before it sends the login', async () => {
  const otherTab = openOtherTab();
  let loginCount = 0;
  const screen = await renderRoute({
    url: '/login',
    handlers: [
      http.post('/api/auth/web/login', ({ response }) => {
        loginCount += 1;
        return response(200).json(LOGIN_ANSWER);
      }),
      answersCurrentUser,
    ],
  });
  await fillInLoginForm({ screen });
  const releaseSessionLock = await otherTab.holdSessionLock();
  const button = screen.getByRole('button', { name: 'Log in' });
  await button.click();

  await expect.poll(isAnyoneWaitingForSessionLock).toBe(true);
  await expect.element(button).toHaveAttribute('aria-busy', 'true');
  expect(loginCount).toBe(0);
  releaseSessionLock();

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(loginCount).toBe(1);
});
