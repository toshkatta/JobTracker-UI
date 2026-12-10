import type { components } from '@/shared/api/schema.d.ts';

import { http } from './http.ts';
import type { renderRoute } from './renderRoute.tsx';

export const USER_EMAIL = 'user@example.com';
export const USER_PASSWORD = 'correct-horse-battery';
export const ACCESS_TOKEN = 'access-token-for-user';

export const problemHeaders = { 'Content-Type': 'application/problem+json' };

// The backend's 401 body for a refresh without a valid refresh cookie.
export const REFRESH_REFUSAL = {
  title: 'Authentication failed',
  status: 401,
  detail: 'Invalid refresh token',
} satisfies components['schemas']['InvalidRefreshCookieProblem'];

// The backend's answer to a successful login.
export const LOGIN_ANSWER = {
  accessToken: ACCESS_TOKEN,
  tokenType: 'Bearer',
  expiresIn: 900,
};

export const acceptsLogin = http.post('/api/auth/web/login', ({ response }) =>
  response(200).json(LOGIN_ANSWER),
);

// What the backend answers a login with a wrong email or password.
export const refusesLogin = http.post('/api/auth/web/login', ({ response }) =>
  response(401).json(
    {
      title: 'Authentication failed',
      status: 401,
      detail: 'Invalid email or password',
    },
    { headers: problemHeaders },
  ),
);

// What the backend answers a refresh with a valid refresh cookie, as after a
// reload while logged in.
export const answersRefresh = http.post(
  '/api/auth/web/refresh',
  ({ response }) => response(200).json(LOGIN_ANSWER),
);

// What the backend answers a refresh without a valid refresh cookie, as on a
// browser that never logged in.
export const refusesRefresh = http.post(
  '/api/auth/web/refresh',
  ({ response }) =>
    response(401).json(REFRESH_REFUSAL, { headers: problemHeaders }),
);

// The backend always answers a logout with 204, revoking and clearing the
// refresh cookie when there is one.
export const acceptsLogout = http.post('/api/auth/web/logout', ({ response }) =>
  response(204).empty(),
);

// Answers only a request carrying the access token from login, as the backend
// does.
export const answersCurrentUser = http.get(
  '/api/users/me',
  ({ request, response }) =>
    request.headers.get('Authorization') === `Bearer ${ACCESS_TOKEN}`
      ? response(200).json({
          id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2d',
          email: USER_EMAIL,
        })
      : response(401).json(
          {
            title: 'Authentication failed',
            status: 401,
            detail: 'Missing, invalid or expired access token',
          },
          { headers: problemHeaders },
        ),
);

type Screen = Awaited<ReturnType<typeof renderRoute>>;

// Fills in the login form as a User does; an empty value leaves its field
// empty.
export async function fillInLoginForm({
  screen,
  email = USER_EMAIL,
  password = USER_PASSWORD,
}: {
  screen: Screen;
  email?: string;
  password?: string;
}) {
  if (email !== '') {
    await screen.getByRole('textbox', { name: 'Email' }).fill(email);
  }
  if (password !== '') {
    await screen.getByLabelText('Password', { exact: true }).fill(password);
  }
}

// Logs in through the login page, which the screen must be showing. Needs
// acceptsLogin and answersCurrentUser among the test's handlers.
export async function logInThroughForm({ screen }: { screen: Screen }) {
  await fillInLoginForm({ screen });
  await screen.getByRole('button', { name: 'Log in' }).click();
}
