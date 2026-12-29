import { HttpResponse } from 'msw';

import type { components } from '@/shared/api/schema.d.ts';

import { http } from './http.ts';
import type { renderRoute } from './renderRoute.tsx';

export const USER_EMAIL = 'user@example.com';
// Too long for one line of the header or the menu.
export const LONG_EMAIL = `${'a'.repeat(88)}@example.com`;
export const USER_PASSWORD = 'correct-horse-battery';
export const ACCESS_TOKEN = 'access-token-for-user';

export const problemHeaders = { 'Content-Type': 'application/problem+json' };

export const CURRENT_USER = {
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2d',
  email: USER_EMAIL,
};

export const REFRESH_REFUSAL = {
  title: 'Authentication failed',
  status: 401,
  detail: 'Invalid refresh token',
} satisfies components['schemas']['InvalidRefreshCookieProblem'];

const ACCESS_TOKEN_REFUSAL = {
  title: 'Authentication failed',
  status: 401,
  detail: 'Missing, invalid or expired access token',
} satisfies components['schemas']['UnauthorizedProblem'];

// The API's Bearer challenge, naming the error when a token was sent.
const accessTokenRefusalHeaders = {
  ...problemHeaders,
  'WWW-Authenticate':
    'Bearer error="invalid_token", error_description="An error occurred while attempting to decode the Jwt: Jwt expired at 2026-12-10T09:00:00Z", error_uri="https://tools.ietf.org/html/rfc6750#section-3.1"',
};

export const LOGIN_ANSWER = {
  accessToken: ACCESS_TOKEN,
  tokenType: 'Bearer',
  expiresIn: 900,
};

export const acceptsLogin = http.post('/api/auth/web/login', ({ response }) =>
  response(200).json(LOGIN_ANSWER),
);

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

export const answersRefresh = http.post(
  '/api/auth/web/refresh',
  ({ response }) => response(200).json(LOGIN_ANSWER),
);

export const refusesRefresh = http.post(
  '/api/auth/web/refresh',
  ({ response }) =>
    response(401).json(REFRESH_REFUSAL, { headers: problemHeaders }),
);

// Every refresh but the start-up's is refused, as once the cookie is no good.
export function refusesLaterRefreshes() {
  let refreshCount = 0;
  return http.post('/api/auth/web/refresh', ({ response }) => {
    refreshCount += 1;
    return refreshCount === 1
      ? undefined
      : response.untyped(answerProblem(REFRESH_REFUSAL));
  });
}

// The backend answers every logout with 204.
export const acceptsLogout = http.post('/api/auth/web/logout', ({ response }) =>
  response(204).empty(),
);

export function countsLogouts() {
  let requestCount = 0;
  const handler = http.post('/api/auth/web/logout', ({ response }) => {
    requestCount += 1;
    return response(204).empty();
  });
  return { getRequestCount: () => requestCount, handler };
}

// Refuses any other token, as the backend does.
export const answersCurrentUser = http.get(
  '/api/users/me',
  ({ request, response }) =>
    request.headers.get('Authorization') === `Bearer ${ACCESS_TOKEN}`
      ? response(200).json(CURRENT_USER)
      : response.untyped(answerAccessTokenRefusal()),
);

type Screen = Awaited<ReturnType<typeof renderRoute>>;

// An empty value leaves its field empty.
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

// The screen must show the login page, and the test's handlers include
// acceptsLogin and answersCurrentUser.
export async function logInThroughForm({ screen }: { screen: Screen }) {
  await fillInLoginForm({ screen });
  await screen.getByRole('button', { name: 'Log in' }).click();
}

// A missing, invalid or expired token's 401, with the challenge header it needs.
export function answerAccessTokenRefusal() {
  return HttpResponse.json(ACCESS_TOKEN_REFUSAL, {
    status: ACCESS_TOKEN_REFUSAL.status,
    headers: accessTokenRefusalHeaders,
  });
}

// answerAccessTokenRefusal sends the 401 left out here. A `status` typed as
// `number` isn't checked: declare the problem with `satisfies`.
type ProblemWithoutChallenge<Problem> = Problem extends { status: 401 }
  ? | components['schemas']['InvalidCredentialsProblem']
    | components['schemas']['InvalidRefreshCookieProblem']
  : Problem;

export function answerProblem<
  const Problem extends components['schemas']['Problem'],
>(problem: Problem & ProblemWithoutChallenge<Problem>) {
  return HttpResponse.json(problem, {
    status: problem.status,
    headers: problemHeaders,
  });
}
