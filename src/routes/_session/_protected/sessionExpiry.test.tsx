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

// A refresh answer: the access token it hands out, a refusal because the
// refresh cookie is no longer valid, or no answer at all.
type RefreshAnswer = { accessToken: string } | 'refused' | 'unanswered';

// The refresh endpoint, answering the first refresh (the start-up one) with
// the first answer, the next with the second, and every later one with the
// last. Counts the refreshes it receives.
function answersRefreshes({ answers }: { answers: RefreshAnswer[] }) {
  const counts = { refreshes: 0 };
  const handler = http.post('/api/auth/web/refresh', ({ response }) => {
    const answer = answers[Math.min(counts.refreshes, answers.length - 1)];
    counts.refreshes += 1;
    if (answer === 'unanswered') {
      return response.untyped(Response.error());
    }
    return answer === 'refused' || answer === undefined
      ? response(401).json(REFRESH_REFUSAL, { headers: problemHeaders })
      : response(200).json({ ...LOGIN_ANSWER, ...answer });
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
  const refresh = answersRefreshes({
    answers: [
      { accessToken: EXPIRED_ACCESS_TOKEN },
      { accessToken: ACCESS_TOKEN },
    ],
  });
  const currentUser = countsCurrentUserRequests();
  const screen = await renderRoute({
    url: '/',
    handlers: [refresh.handler, currentUser.handler, answersCurrentUser],
  });

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  // The start-up refresh, then the one after the 401.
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
      answersRefreshes({ answers: [{ accessToken: EXPIRED_ACCESS_TOKEN }] })
        .handler,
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
  const refresh = answersRefreshes({
    answers: [{ accessToken: EXPIRED_ACCESS_TOKEN }, 'refused'],
  });
  const screen = await renderRoute({
    url: '/?status=interview',
    handlers: [refresh.handler, answersCurrentUser],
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
  expect(refresh.counts.refreshes).toBe(2);
});

// The refresh may never have reached the backend, so the refresh cookie may
// still be good: the User stays logged in, and the refused request fails as
// unanswered, like any request that gets no answer.
it('keeps the User logged in on the page they were on when the refresh gets no answer', async () => {
  const refresh = answersRefreshes({
    answers: [{ accessToken: EXPIRED_ACCESS_TOKEN }, 'unanswered'],
  });
  const screen = await renderRoute({
    url: '/?status=interview',
    handlers: [refresh.handler, answersCurrentUser],
  });

  await expect.poll(() => refresh.counts.refreshes).toBe(2);
  await expect.poll(isAnyRenderedRouteFetching).toBe(false);
  await expect.poll(() => screen.router.state.status).toBe('idle');
  expect(screen.router.state.location.href).toBe('/?status=interview');
  await expect
    .element(
      screen.getByText('Your session expired. Log in again.', { exact: true }),
    )
    .not.toBeInTheDocument();
});

// No page sends several protected requests at once yet, so this test sends
// them itself, through the client every feature uses (see ticket 05's
// comments). Requests refused together, as after the User returns to a tab
// left open past the token's 15 minutes, must spend the single-use refresh
// token once: a second refresh with it would be Token Reuse, which logs the
// User out everywhere.
it('renews once and retries each request once when three requests are refused at the same moment', async () => {
  const refreshedToken = 'access-token-after-refresh';
  const simultaneousRequestCount = 3;
  const refresh = answersRefreshes({
    answers: [{ accessToken: ACCESS_TOKEN }, { accessToken: refreshedToken }],
  });
  let validToken = ACCESS_TOKEN;
  let refusedCount = 0;
  let retryCount = 0;
  let releaseRefusals = () => {};
  const refusalsReleased = new Promise<void>((resolve) => {
    releaseRefusals = resolve;
  });
  const screen = await renderRoute({
    url: '/',
    handlers: [
      refresh.handler,
      http.get('/api/users/me', async ({ request, response }) => {
        if (request.headers.get('Authorization') === `Bearer ${validToken}`) {
          if (validToken === refreshedToken) {
            retryCount += 1;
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
  // The start-up refresh, then one more.
  expect(refresh.counts.refreshes).toBe(2);
  expect(refusedCount).toBe(simultaneousRequestCount);
  expect(retryCount).toBe(simultaneousRequestCount);
});
