import { beforeEach, expect, it } from 'vitest';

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
import { isAnyRenderedRouteFetching } from '@/test/renderedRoutes.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { showHeaderControls } from '@/test/viewport.ts';

beforeEach(showHeaderControls);

const EXPIRED_ACCESS_TOKEN = 'expired-access-token';

type RefreshAnswer = { accessToken: string } | 'refused' | 'unanswered';

// Answers the nth refresh with the nth answer, every later one with the last.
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

// The refresh may never have reached the backend, so the cookie may still be
// good: the User stays logged in.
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

// No page sends parallel requests yet, so this test sends them through the
// shared client (see ticket 05). Refused together, they spend one refresh.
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
