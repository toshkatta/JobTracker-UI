import { expect, it } from 'vitest';

import { apiClient } from '@/shared/api/client.ts';
import { http } from '@/test/http.ts';
import {
  ACCESS_TOKEN,
  ACCESS_TOKEN_REFUSAL,
  accessTokenRefusalHeaders,
  answersCurrentUser,
  CURRENT_USER,
  LOGIN_ANSWER,
  problemHeaders,
  REFRESH_REFUSAL,
  USER_EMAIL,
} from '@/test/logIn.ts';
import {
  isAnyRenderedRouteFetching,
  renderRoute,
} from '@/test/renderRoute.tsx';

// A token the backend has stopped accepting: its 15 minutes are up.
const EXPIRED_ACCESS_TOKEN = 'expired-access-token';

// The refresh endpoint, counting the refreshes it receives. The start-up
// refresh hands out a token that has already expired, so the first protected
// request is refused; every later refresh hands out the token from login,
// which answersCurrentUser accepts.
function countsRefreshes() {
  const counts = { refreshes: 0 };
  const handler = http.post('/api/auth/web/refresh', ({ response }) => {
    counts.refreshes += 1;
    return response(200).json(
      counts.refreshes === 1
        ? { ...LOGIN_ANSWER, accessToken: EXPIRED_ACCESS_TOKEN }
        : LOGIN_ANSWER,
    );
  });
  return { handler, counts };
}

// Counts the current-user requests, then leaves each to the handlers after it.
function countsCurrentUserRequests() {
  const counts = { requests: 0 };
  const handler = http.get('/api/users/me', () => {
    counts.requests += 1;
    return undefined;
  });
  return { handler, counts };
}

it('renews an expired session once, retries the refused request once and shows the page', async () => {
  const refresh = countsRefreshes();
  const currentUser = countsCurrentUserRequests();
  const screen = await renderRoute({
    url: '/',
    handlers: [refresh.handler, currentUser.handler, answersCurrentUser],
  });

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  // The start-up refresh, then the renewal.
  expect(refresh.counts.refreshes).toBe(2);
  // The refused request, then its retry.
  expect(currentUser.counts.requests).toBe(2);
});

it('does not retry a request a second time when the retry is refused too', async () => {
  const currentUser = countsCurrentUserRequests();
  await renderRoute({
    url: '/',
    handlers: [
      // Every refresh hands out a token the backend refuses.
      http.post('/api/auth/web/refresh', ({ response }) =>
        response(200).json({
          ...LOGIN_ANSWER,
          accessToken: EXPIRED_ACCESS_TOKEN,
        }),
      ),
      currentUser.handler,
      answersCurrentUser,
    ],
  });

  await expect.poll(() => currentUser.counts.requests).toBe(2);
  // Nothing more is on its way.
  await expect.poll(isAnyRenderedRouteFetching).toBe(false);
  expect(currentUser.counts.requests).toBe(2);
});

it('sends the User to log in, back to the page they were on, when their session cannot be renewed', async () => {
  let refreshCount = 0;
  const screen = await renderRoute({
    url: '/?status=interview',
    handlers: [
      // The start-up refresh hands out a token that has already expired, and
      // the renewal finds the refresh cookie no longer valid.
      http.post('/api/auth/web/refresh', ({ response }) => {
        refreshCount += 1;
        return refreshCount === 1
          ? response(200).json({
              ...LOGIN_ANSWER,
              accessToken: EXPIRED_ACCESS_TOKEN,
            })
          : response(401).json(REFRESH_REFUSAL, { headers: problemHeaders });
      }),
      answersCurrentUser,
    ],
  });

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  await expect
    .element(
      screen.getByText('Your session expired. Log in again.', { exact: true }),
    )
    .toBeVisible();
  expect(screen.router.state.location.pathname).toBe('/login');
  expect(screen.router.state.location.search).toEqual({
    returnPath: '/?status=interview',
  });
  expect(refreshCount).toBe(2);
});

// No page sends several protected requests at once yet, so this test sends
// them itself, through the client every feature uses (see ticket 05's
// comments). Requests refused together, as after the User returns to a tab
// left open past the token's 15 minutes, must spend the single-use refresh
// token once: a second refresh with it would be Token Reuse, which logs the
// User out everywhere.
it('renews once and retries each request once when three requests are refused at the same moment', async () => {
  const refreshedToken = 'access-token-after-renewal';
  const simultaneousRequestCount = 3;
  let validToken = ACCESS_TOKEN;
  let refreshCount = 0;
  let refusedCount = 0;
  const retriedTokens: string[] = [];
  let releaseRefusals = () => {};
  const refusalsReleased = new Promise<void>((resolve) => {
    releaseRefusals = resolve;
  });
  const screen = await renderRoute({
    url: '/',
    handlers: [
      http.post('/api/auth/web/refresh', ({ response }) => {
        refreshCount += 1;
        return response(200).json(
          refreshCount === 1
            ? LOGIN_ANSWER
            : { ...LOGIN_ANSWER, accessToken: refreshedToken },
        );
      }),
      http.get('/api/users/me', async ({ request, response }) => {
        const authorization = request.headers.get('Authorization');
        if (authorization === `Bearer ${validToken}`) {
          if (validToken === refreshedToken) {
            retriedTokens.push(refreshedToken);
          }
          return response(200).json(CURRENT_USER);
        }
        // Holds every refusal until all three requests have arrived, so
        // they are refused at the same moment.
        refusedCount += 1;
        if (refusedCount === simultaneousRequestCount) {
          releaseRefusals();
        }
        await refusalsReleased;
        return response(401).json(ACCESS_TOKEN_REFUSAL, {
          headers: accessTokenRefusalHeaders,
        });
      }),
    ],
  });
  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();

  // The access token from start-up expires.
  validToken = refreshedToken;
  const answers = await Promise.all(
    Array.from({ length: simultaneousRequestCount }, () =>
      apiClient.GET('/api/users/me'),
    ),
  );

  expect(answers.map(({ response }) => response.status)).toEqual([
    200, 200, 200,
  ]);
  // The start-up refresh, then one renewal.
  expect(refreshCount).toBe(2);
  expect(retriedTokens).toHaveLength(simultaneousRequestCount);
});
