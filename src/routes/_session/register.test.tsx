import { beforeEach, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import type { components } from '@/shared/api/schema.d.ts';
import { fakeClock } from '@/test/fakeClock.ts';
import { waitTwoFrames } from '@/test/frames.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  acceptsLogin,
  answersCurrentUser,
  answersRefresh,
  CURRENT_USER,
  LOGIN_ANSWER,
  problemHeaders,
  USER_EMAIL,
  USER_PASSWORD,
} from '@/test/logIn.ts';
import {
  isAnyoneWaitingForSessionLock,
  openOtherTab,
} from '@/test/otherTab.ts';
import {
  rateLimitHeaders,
  rateLimits,
  TOO_MANY_REQUESTS,
} from '@/test/rateLimit.ts';
import {
  acceptsRegister,
  fillInRegisterForm,
  refusesTakenEmail,
  registerThroughForm,
} from '@/test/register.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { showHeaderControls } from '@/test/viewport.ts';

beforeEach(showHeaderControls);

function countsRegisterRequests() {
  const counts = { registers: 0 };
  const handler = http.post('/api/auth/register', ({ response }) => {
    counts.registers += 1;
    return response(201).json(CURRENT_USER);
  });
  return { handler, counts };
}

function answersRegisterWith400(
  problem: components['schemas']['BadRequestProblem'],
) {
  return http.post('/api/auth/register', ({ response }) =>
    response(400).json(problem, { headers: problemHeaders }),
  );
}

const GENERAL_FAILURE =
  "Something went wrong and your account wasn't created. Try again in a moment.";

const EMOJI = '\u{1F511}';
const PRECOMPOSED_E_ACUTE = '\u00e9';
const DECOMPOSED_E_ACUTE = 'e\u0301';

function response503() {
  return new Response(null, { status: 503 });
}

it('registers, logs in with the same credentials and lands on home with the new email in the header', async () => {
  const requestBodies: { path: string; body: unknown }[] = [];
  const screen = await renderRoute({
    url: '/register',
    handlers: [
      http.post('/api/auth/register', async ({ request, response }) => {
        requestBodies.push({ path: 'register', body: await request.json() });
        return response(201).json(CURRENT_USER);
      }),
      http.post('/api/auth/web/login', async ({ request, response }) => {
        requestBodies.push({ path: 'login', body: await request.json() });
        return response(200).json(LOGIN_ANSWER);
      }),
      answersCurrentUser,
    ],
  });

  await registerThroughForm({ screen });

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
  const credentials = { email: USER_EMAIL, password: USER_PASSWORD };
  expect(requestBodies).toEqual([
    { path: 'register', body: credentials },
    { path: 'login', body: credentials },
  ]);
});

it('lands on the page the visitor asked for after registering', async () => {
  const screen = await renderRoute({
    url: `/register?returnPath=${encodeURIComponent('/?status=interview')}`,
    handlers: [acceptsRegister, acceptsLogin, answersCurrentUser],
  });

  await registerThroughForm({ screen });

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/?status=interview');
});

it('sends a logged-in User who opens the register page to home', async () => {
  const screen = await renderRoute({
    url: '/register',
    handlers: [answersRefresh, answersCurrentUser],
  });

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(screen.router.state.location.pathname).toBe('/');
});

it('says on the email field that an account already exists when the email is taken', async () => {
  const screen = await renderRoute({
    url: '/register',
    handlers: [refusesTakenEmail],
  });

  await registerThroughForm({ screen });

  const email = screen.getByRole('textbox', { name: 'Email' });
  await expect
    .element(email)
    .toHaveAccessibleDescription(
      'An account with this email already exists. Log in instead.',
    );
  await expect.element(email).toHaveFocus();
  expect(screen.router.state.location.pathname).toBe('/register');
});

it('shows the backend’s field errors next to their fields, the first one per field', async () => {
  const screen = await renderRoute({
    url: '/register',
    handlers: [
      answersRegisterWith400({
        title: 'Validation failed',
        status: 400,
        detail: 'Request validation failed',
        errors: [
          { field: 'password', message: 'must not be blank' },
          {
            field: 'password',
            message: 'length must be between 8 and 128 characters',
          },
          { field: 'email', message: 'must be a well-formed email address' },
        ],
      }),
    ],
  });

  await registerThroughForm({ screen });

  const email = screen.getByRole('textbox', { name: 'Email' });
  await expect
    .element(email)
    .toHaveAccessibleDescription('must be a well-formed email address');
  await expect.element(email).toHaveFocus();
  await expect
    .element(screen.getByLabelText('Password', { exact: true }))
    .toHaveAccessibleDescription('must not be blank At least 8 characters.');
});

it('checks the first password again when the second one changes', async () => {
  const screen = await renderRoute({
    url: '/register',
    handlers: [
      answersRegisterWith400({
        title: 'Validation failed',
        status: 400,
        detail: 'Request validation failed',
        errors: [{ field: 'password', message: 'must not be blank' }],
      }),
    ],
  });
  const refusal = screen.getByText('must not be blank', { exact: true });

  await registerThroughForm({ screen });
  await expect.element(refusal).toBeVisible();
  await screen
    .getByLabelText('Confirm password', { exact: true })
    .fill(`${USER_PASSWORD}x`);

  await expect.element(refusal).not.toBeInTheDocument();
});

it('shows a backend 400 without field errors as a form-level message', async () => {
  const screen = await renderRoute({
    url: '/register',
    handlers: [
      answersRegisterWith400({
        title: 'Bad Request',
        status: 400,
        detail: 'Failed to read request',
      }),
    ],
  });

  await registerThroughForm({ screen });

  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('Failed to read request');
});

it('shows a general message when the server fails', async () => {
  const screen = await renderRoute({
    url: '/register',
    handlers: [
      http.post('/api/auth/register', ({ response }) =>
        response.untyped(response503()),
      ),
    ],
  });

  await registerThroughForm({ screen });

  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent(GENERAL_FAILURE);
});

it("says the server can't be reached, keeping what was typed, when no answer arrives", async () => {
  const screen = await renderRoute({
    url: '/register',
    handlers: [
      http.post('/api/auth/register', ({ response }) =>
        response.untyped(Response.error()),
      ),
    ],
  });

  await registerThroughForm({ screen });

  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent("Can't reach the server. Check your connection.");
  await expect
    .element(screen.getByRole('textbox', { name: 'Email' }))
    .toHaveValue(USER_EMAIL);
  await expect
    .element(screen.getByLabelText('Password', { exact: true }))
    .toHaveValue(USER_PASSWORD);
  await expect
    .element(screen.getByLabelText('Confirm password', { exact: true }))
    .toHaveValue(USER_PASSWORD);
});

it.each([
  ['fails', () => response503()],
  ['gets no answer', () => Response.error()],
  [
    'is refused',
    () =>
      Response.json(
        {
          title: 'Authentication failed',
          status: 401,
          detail: 'Invalid email or password',
        },
        { status: 401, headers: problemHeaders },
      ),
  ],
  [
    'is rate-limited',
    () =>
      Response.json(TOO_MANY_REQUESTS, {
        status: 429,
        headers: rateLimitHeaders('42'),
      }),
  ],
])(
  'sends the visitor to log in, keeping the return path, when the account is created but the login %s',
  async (_case, makeResponse) => {
    const returnPath = '/?status=interview';
    const screen = await renderRoute({
      url: `/register?returnPath=${encodeURIComponent(returnPath)}`,
      handlers: [
        acceptsRegister,
        http.post('/api/auth/web/login', ({ response }) =>
          response.untyped(makeResponse()),
        ),
      ],
    });

    await registerThroughForm({ screen });

    await expect
      .element(
        screen.getByText('Your account was created. Log in to continue.', {
          exact: true,
        }),
      )
      .toBeVisible();
    await expect
      .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
      .toBeVisible();
    await expect
      .element(screen.getByRole('textbox', { name: 'Email' }))
      .toHaveValue(USER_EMAIL);
    const password = screen.getByLabelText('Password', { exact: true });
    await expect.element(password).toHaveFocus();
    await expect.element(password).toHaveValue('');
    expect(screen.router.state.location.href).toBe(
      `/login?returnPath=${encodeURIComponent(returnPath)}`,
    );
  },
);

it('says how long to wait, keeping what was typed, and disables the button when registrations are rate-limited', async () => {
  const screen = await renderRoute({
    url: '/register',
    handlers: [rateLimits({ path: '/api/auth/register', retryAfter: '359' })],
  });

  await registerThroughForm({ screen });

  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('Too many attempts. Try again in 6 minutes.');
  await expect
    .element(screen.getByRole('button', { name: 'Create account' }))
    .toBeDisabled();
  // Announced with the message when it appears, not again on every tick.
  await expect
    .element(screen.getByRole('alert').getByText('6 minutes', { exact: true }))
    .toHaveAttribute('aria-live', 'off');
  await expect
    .element(screen.getByRole('textbox', { name: 'Email' }))
    .toHaveValue(USER_EMAIL);
  await expect
    .element(screen.getByLabelText('Password', { exact: true }))
    .toHaveValue(USER_PASSWORD);
  await expect
    .element(screen.getByLabelText('Confirm password', { exact: true }))
    .toHaveValue(USER_PASSWORD);
});

it('counts the registration wait down and enables the button again when it ends', async () => {
  const clock = fakeClock();
  const screen = await renderRoute({
    url: '/register',
    handlers: [rateLimits({ path: '/api/auth/register', retryAfter: '42' })],
  });

  await registerThroughForm({ screen });
  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('Too many attempts. Try again in 42 seconds.');

  clock.advance(41_000);
  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('Too many attempts. Try again in 1 second.');

  clock.advance(1000);
  await expect.element(screen.getByRole('alert')).not.toBeInTheDocument();
  await expect
    .element(screen.getByRole('button', { name: 'Create account' }))
    .toBeEnabled();
});

it('says to try again later, with the button enabled, when a rate-limited registration gives no wait', async () => {
  const screen = await renderRoute({
    url: '/register',
    handlers: [rateLimits({ path: '/api/auth/register' })],
  });

  await registerThroughForm({ screen });

  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('Too many attempts. Try again later.');
  await expect
    .element(screen.getByRole('button', { name: 'Create account' }))
    .toBeEnabled();
});

it('shows the password rule as a hint under the password field', async () => {
  const screen = await renderRoute({ url: '/register' });

  await expect
    .element(screen.getByLabelText('Password', { exact: true }))
    .toHaveAccessibleDescription('At least 8 characters.');
});

it('asks for every field, and sends nothing, when they are empty', async () => {
  const { handler, counts } = countsRegisterRequests();
  const screen = await renderRoute({ url: '/register', handlers: [handler] });

  await screen.getByRole('button', { name: 'Create account' }).click();

  const email = screen.getByRole('textbox', { name: 'Email' });
  await expect.element(email).toHaveAccessibleDescription('Enter your email.');
  await expect.element(email).toHaveFocus();
  await expect
    .element(screen.getByLabelText('Password', { exact: true }))
    .toHaveAccessibleDescription('Enter a password. At least 8 characters.');
  await expect
    .element(screen.getByLabelText('Confirm password', { exact: true }))
    .toHaveAccessibleDescription('Enter your password again.');
  expect(counts.registers).toBe(0);
});

it('asks for a valid email address, and sends nothing, when the email is malformed', async () => {
  const { handler, counts } = countsRegisterRequests();
  const screen = await renderRoute({ url: '/register', handlers: [handler] });

  await fillInRegisterForm({ screen, email: 'user@' });
  await screen.getByRole('button', { name: 'Create account' }).click();

  await expect
    .element(screen.getByRole('textbox', { name: 'Email' }))
    .toHaveAccessibleDescription('Enter a valid email address.');
  expect(counts.registers).toBe(0);
});

it('refuses an email longer than 255 characters, and sends nothing', async () => {
  const { handler, counts } = countsRegisterRequests();
  const screen = await renderRoute({ url: '/register', handlers: [handler] });

  await fillInRegisterForm({
    screen,
    email: `${'a'.repeat(244)}@example.com`,
  });
  await screen.getByRole('button', { name: 'Create account' }).click();

  await expect
    .element(screen.getByRole('textbox', { name: 'Email' }))
    .toHaveAccessibleDescription(
      'Use an email address of at most 255 characters.',
    );
  expect(counts.registers).toBe(0);
});

it.each([
  ['shorter than 8', 'a'.repeat(7), 'Use at least 8 characters.'],
  [
    'longer than 128',
    'a'.repeat(129),
    'Use at most 128 characters. At least 8 characters.',
  ],
  [
    'of 7 emoji (14 UTF-16 units) as shorter than 8',
    EMOJI.repeat(7),
    'Use at least 8 characters.',
  ],
])(
  'refuses a password %s characters, and sends nothing',
  async (_case, password, description) => {
    const { handler, counts } = countsRegisterRequests();
    const screen = await renderRoute({
      url: '/register',
      handlers: [handler],
    });

    await fillInRegisterForm({ screen, password });
    await screen.getByRole('button', { name: 'Create account' }).click();

    await expect
      .element(screen.getByLabelText('Password', { exact: true }))
      .toHaveAccessibleDescription(description);
    expect(counts.registers).toBe(0);
  },
);

it('never shows the hint about the length together with its error', async () => {
  const screen = await renderRoute({ url: '/register' });
  const password = screen.getByLabelText('Password', { exact: true });
  const hint = screen.getByText('At least 8 characters.', { exact: true });
  const error = screen.getByText('Use at least 8 characters.', { exact: true });
  await expect.element(hint).toBeVisible();

  await fillInRegisterForm({ screen, password: 'short' });
  await screen.getByRole('button', { name: 'Create account' }).click();
  await expect.element(error).toBeVisible();
  await expect.element(hint).not.toBeVisible();

  await password.fill(USER_PASSWORD);
  await expect.element(error).not.toBeInTheDocument();
  await expect.element(hint).toBeVisible();
});

it.each([
  ['of 128 characters', 'a'.repeat(128)],
  ['of 8 emoji', EMOJI.repeat(8)],
  ['of 37 × é', PRECOMPOSED_E_ACUTE.repeat(37)],
  [
    'of 128 decomposed é, counting them as composed',
    DECOMPOSED_E_ACUTE.repeat(128),
  ],
])('sends a password %s exactly as typed', async (_case, password) => {
  const sentPasswords: string[] = [];
  const screen = await renderRoute({
    url: '/register',
    handlers: [
      http.post('/api/auth/register', async ({ request, response }) => {
        sentPasswords.push((await request.json()).password);
        return response(201).json(CURRENT_USER);
      }),
      acceptsLogin,
      answersCurrentUser,
    ],
  });

  await fillInRegisterForm({ screen, password });
  await screen.getByRole('button', { name: 'Create account' }).click();

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(sentPasswords).toEqual([password]);
});

it('says the passwords don’t match, and sends nothing, when the confirmation differs', async () => {
  const { handler, counts } = countsRegisterRequests();
  const screen = await renderRoute({ url: '/register', handlers: [handler] });

  await fillInRegisterForm({
    screen,
    passwordConfirmation: `${USER_PASSWORD}x`,
  });
  await screen.getByRole('button', { name: 'Create account' }).click();

  const confirmation = screen.getByLabelText('Confirm password', {
    exact: true,
  });
  await expect
    .element(confirmation)
    .toHaveAccessibleDescription("The passwords don't match.");
  await expect.element(confirmation).toHaveFocus();
  expect(counts.registers).toBe(0);
});

it('checks the confirmation again when a mismatch is corrected in the first password, and not before the first submit', async () => {
  const screen = await renderRoute({ url: '/register' });
  const password = screen.getByLabelText('Password', { exact: true });
  const confirmation = screen.getByLabelText('Confirm password', {
    exact: true,
  });
  const mismatch = screen.getByText("The passwords don't match.", {
    exact: true,
  });

  await fillInRegisterForm({
    screen,
    password: `${USER_PASSWORD}x`,
    passwordConfirmation: USER_PASSWORD,
  });
  await password.click();
  await userEvent.keyboard('y');
  await waitTwoFrames();
  await expect.element(mismatch).not.toBeInTheDocument();
  await screen.getByRole('button', { name: 'Create account' }).click();
  await expect.element(mismatch).toBeVisible();

  await password.fill(USER_PASSWORD);
  await expect.element(mismatch).not.toBeInTheDocument();
  await password.fill(`${USER_PASSWORD}x`);
  await expect.element(mismatch).toBeVisible();
  await confirmation.fill(`${USER_PASSWORD}x`);
  await expect.element(mismatch).not.toBeInTheDocument();
});

it('disables the submit button and marks it busy while registering', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderRoute({
    url: '/register',
    handlers: [
      http.post('/api/auth/register', async ({ response }) => {
        await answerAllowed;
        return response(201).json(CURRENT_USER);
      }),
      acceptsLogin,
      answersCurrentUser,
    ],
  });

  await registerThroughForm({ screen });
  const submit = screen.getByRole('button', { name: 'Create account' });

  await expect.element(submit).toBeDisabled();
  await expect.element(submit).toHaveAttribute('aria-busy', 'true');

  allowAnswer();

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
});

it('links to the login page, keeping the return path', async () => {
  const returnPath = '/?status=interview';
  const screen = await renderRoute({
    url: `/register?returnPath=${encodeURIComponent(returnPath)}`,
  });

  await screen.getByRole('link', { name: 'Log in' }).click();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe(
    `/login?returnPath=${encodeURIComponent(returnPath)}`,
  );
});

it('is linked from the login page, keeping the return path', async () => {
  const returnPath = '/?status=interview';
  const screen = await renderRoute({
    url: `/login?returnPath=${encodeURIComponent(returnPath)}`,
  });

  await screen.getByRole('link', { name: 'Create an account' }).click();

  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Create an account' }),
    )
    .toBeVisible();
  expect(screen.router.state.location.href).toBe(
    `/register?returnPath=${encodeURIComponent(returnPath)}`,
  );
});

it('waits for a refresh or a logout in another tab before it logs the new User in', async () => {
  const otherTab = openOtherTab();
  let loginCount = 0;
  const screen = await renderRoute({
    url: '/register',
    handlers: [
      acceptsRegister,
      http.post('/api/auth/web/login', ({ response }) => {
        loginCount += 1;
        return response(200).json(LOGIN_ANSWER);
      }),
      answersCurrentUser,
    ],
  });
  await fillInRegisterForm({ screen });
  const releaseSessionLock = await otherTab.holdSessionLock();
  const button = screen.getByRole('button', { name: 'Create account' });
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
