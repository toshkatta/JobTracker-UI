import { expect, it } from 'vitest';

import { http } from '@/test/http.ts';
import {
  acceptsLogout,
  ACCESS_TOKEN,
  ACCESS_TOKEN_REFUSAL,
  accessTokenRefusalHeaders,
  answersCurrentUser,
  answersRefresh,
  CURRENT_USER,
  LOGIN_ANSWER,
  refusesRefresh,
  USER_EMAIL,
} from '@/test/logIn.ts';
import {
  isAnyoneWaitingForSessionLock,
  openOtherTab,
} from '@/test/otherTab.ts';
import { renderRoute } from '@/test/renderRoute.tsx';

// The test plays another tab of the app, through the same Web Lock and
// BroadcastChannel a real one uses. Each Refresh Token works once, so two
// tabs refreshing at the same moment would be Token Reuse, which logs the
// User out everywhere.

// Answers every refresh with the given access token, and counts them.
function countsRefreshes({ accessToken = ACCESS_TOKEN } = {}) {
  const counts = { refreshes: 0 };
  const handler = http.post('/api/auth/web/refresh', ({ response }) => {
    counts.refreshes += 1;
    return response(200).json({ ...LOGIN_ANSWER, accessToken });
  });
  return { handler, counts };
}

it('waits for a refresh in another tab and uses the token it shares instead of refreshing', async () => {
  const otherTab = openOtherTab();
  const releaseSessionLock = await otherTab.holdSessionLock();
  const refresh = countsRefreshes();
  const screen = await renderRoute({
    url: '/',
    handlers: [refresh.handler, answersCurrentUser],
  });

  // Still waiting for the other tab, long enough to show the spinner.
  await expect
    .element(screen.getByRole('status', { name: 'Checking your session' }))
    .toBeVisible();
  expect(refresh.counts.refreshes).toBe(0);

  await otherTab.shareAccessToken(ACCESS_TOKEN);
  releaseSessionLock();

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(refresh.counts.refreshes).toBe(0);
});

it('waits for a refresh another tab started after its token expired, and retries with the token it shares', async () => {
  const otherTab = openOtherTab();
  // The start-up refresh hands out a token that has already expired.
  const refresh = countsRefreshes({ accessToken: 'expired-access-token' });
  let releaseSessionLock: (() => void) | undefined;
  const screen = await renderRoute({
    url: '/',
    handlers: [
      refresh.handler,
      http.get('/api/users/me', async ({ request, response }) => {
        if (request.headers.get('Authorization') === `Bearer ${ACCESS_TOKEN}`) {
          return response(200).json(CURRENT_USER);
        }
        // The other tab's token expired at the same moment, and it started
        // refreshing first.
        releaseSessionLock = await otherTab.holdSessionLock();
        return response(401).json(ACCESS_TOKEN_REFUSAL, {
          headers: accessTokenRefusalHeaders,
        });
      }),
    ],
  });

  // The other tab holds the lock, and this one is queued behind it.
  await expect.poll(() => releaseSessionLock).toBeDefined();
  await expect.poll(isAnyoneWaitingForSessionLock).toBe(true);
  // Only the start-up refresh.
  expect(refresh.counts.refreshes).toBe(1);

  await otherTab.shareAccessToken(ACCESS_TOKEN);
  releaseSessionLock?.();

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(refresh.counts.refreshes).toBe(1);
});

it('shares the token it obtains with the other tabs', async () => {
  const otherTab = openOtherTab();
  const screen = await renderRoute({
    url: '/',
    handlers: [answersRefresh, answersCurrentUser],
  });
  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();

  await expect
    .poll(() => otherTab.receivedAccessTokens())
    .toEqual([ACCESS_TOKEN]);
});

it('logs the other tabs out when the User logs out', async () => {
  const otherTab = openOtherTab();
  const screen = await renderRoute({
    url: '/',
    handlers: [answersRefresh, answersCurrentUser, acceptsLogout],
  });

  await screen.getByRole('button', { name: 'Log out' }).click();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  await expect.poll(() => otherTab.hasReceivedLogout()).toBe(true);
});

it('ends the session and says why when the User logs out in another tab', async () => {
  const otherTab = openOtherTab();
  const screen = await renderRoute({
    url: '/?status=interview',
    handlers: [answersRefresh, answersCurrentUser],
  });
  const signedIn = screen
    .getByRole('banner')
    .getByText(`Signed in as ${USER_EMAIL}`);
  await expect.element(signedIn).toBeVisible();

  await otherTab.logOut();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  await expect
    .element(
      screen.getByText('You were logged out in another tab.', { exact: true }),
    )
    .toBeVisible();
  await expect.element(signedIn).not.toBeInTheDocument();
  expect(screen.router.state.location.pathname).toBe('/login');
  expect(screen.router.state.location.search).toEqual({
    returnPath: '/?status=interview',
  });
});

it('logs in and returns to the page it was on when the User logs in in another tab', async () => {
  const otherTab = openOtherTab();
  const screen = await renderRoute({
    url: '/login?returnPath=%2F%3Fstatus%3Dinterview',
    handlers: [refusesRefresh, answersCurrentUser],
  });
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();

  await otherTab.shareAccessToken(ACCESS_TOKEN);

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/?status=interview');
});

// Logging out while another tab refreshes would let that refresh finish after
// the logout and share a token that logs every tab back in.
it('waits for a refresh in another tab before logging out', async () => {
  const otherTab = openOtherTab();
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
  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  const releaseSessionLock = await otherTab.holdSessionLock();

  await screen.getByRole('button', { name: 'Log out' }).click();

  await expect.poll(isAnyoneWaitingForSessionLock).toBe(true);
  expect(logoutRequestCount).toBe(0);

  await otherTab.shareAccessToken(ACCESS_TOKEN);
  releaseSessionLock();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  expect(logoutRequestCount).toBe(1);
});
