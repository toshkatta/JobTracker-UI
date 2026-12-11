import { expect, it } from 'vitest';

import { http } from '@/test/http.ts';
import {
  acceptsLogin,
  acceptsLogout,
  ACCESS_TOKEN,
  ACCESS_TOKEN_REFUSAL,
  accessTokenRefusalHeaders,
  answersCurrentUser,
  answersRefresh,
  CURRENT_USER,
  LOGIN_ANSWER,
  logInThroughForm,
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

  await otherTab.shareRefreshedToken(ACCESS_TOKEN);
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

  await otherTab.shareRefreshedToken(ACCESS_TOKEN);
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
    .poll(() => otherTab.receivedTokens({ type: 'refreshed' }))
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

  await otherTab.shareRefreshedToken(ACCESS_TOKEN);
  releaseSessionLock();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  expect(logoutRequestCount).toBe(1);
});

it('tells the other tabs when the User logs in', async () => {
  const otherTab = openOtherTab();
  const screen = await renderRoute({
    url: '/login',
    handlers: [refusesRefresh, acceptsLogin, answersCurrentUser],
  });

  await logInThroughForm({ screen });

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  await expect
    .poll(() => otherTab.receivedTokens({ type: 'loggedIn' }))
    .toEqual([ACCESS_TOKEN]);
});

// The token a login in another tab hands out: the User's own, or another
// User's.
const SAME_USER_LOGIN_TOKEN = 'access-token-from-login-in-another-tab';
const OTHER_USER_TOKEN = 'access-token-for-other-user';
const OTHER_USER = {
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2f',
  email: 'other-user@example.com',
};

// The current User for whichever of the three tokens the request carries,
// as the backend answers it; any other token is refused.
const answersEachUser = http.get('/api/users/me', ({ request, response }) => {
  const authorization = request.headers.get('Authorization');
  if (authorization === `Bearer ${OTHER_USER_TOKEN}`) {
    return response(200).json(OTHER_USER);
  }
  if (authorization === `Bearer ${SAME_USER_LOGIN_TOKEN}`) {
    return response(200).json(CURRENT_USER);
  }
  return undefined;
});

// Renders the page logged in, then plays a logout in another tab, which
// leaves this tab on the login page with the page as its return path.
async function renderLoggedOutByOtherTab({
  handlers = [],
}: { handlers?: Parameters<typeof renderRoute>[0]['handlers'] } = {}) {
  const otherTab = openOtherTab();
  const screen = await renderRoute({
    url: '/?status=interview',
    handlers: [
      ...handlers,
      answersRefresh,
      answersEachUser,
      answersCurrentUser,
    ],
  });
  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  await otherTab.logOut();
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  return { screen, otherTab };
}

it('logs in and returns to the page it was on when the User logs in again in another tab', async () => {
  const { screen, otherTab } = await renderLoggedOutByOtherTab();

  await otherTab.shareLogin(SAME_USER_LOGIN_TOKEN);

  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/?status=interview');
  await expect
    .element(screen.getByText(/^You logged in as /))
    .not.toBeInTheDocument();
});

it('goes home and says who is logged in when another User logs in in another tab', async () => {
  const { screen, otherTab } = await renderLoggedOutByOtherTab();

  await otherTab.shareLogin(OTHER_USER_TOKEN);

  await expect
    .element(
      screen.getByRole('banner').getByText(`Signed in as ${OTHER_USER.email}`),
    )
    .toBeVisible();
  await expect
    .element(
      screen.getByText(`You logged in as ${OTHER_USER.email} in another tab.`, {
        exact: true,
      }),
    )
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});

it('leaves the page it was showing when another User logs in in another tab', async () => {
  const otherTab = openOtherTab();
  const screen = await renderRoute({
    url: '/?status=interview',
    handlers: [answersRefresh, answersEachUser, answersCurrentUser],
  });
  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();

  await otherTab.shareLogin(OTHER_USER_TOKEN);

  await expect
    .element(
      screen.getByRole('banner').getByText(`Signed in as ${OTHER_USER.email}`),
    )
    .toBeVisible();
  await expect
    .element(
      screen.getByText(`You logged in as ${OTHER_USER.email} in another tab.`, {
        exact: true,
      }),
    )
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});

// Unable to tell whose session it is, the tab never returns to a page that
// may belong to someone else.
it('goes home without a toast when it cannot tell who logged in in another tab', async () => {
  let isServerDown = false;
  const { screen, otherTab } = await renderLoggedOutByOtherTab({
    handlers: [
      http.get('/api/users/me', ({ response }) =>
        isServerDown
          ? response.untyped(new Response(null, { status: 503 }))
          : undefined,
      ),
    ],
  });
  isServerDown = true;

  await otherTab.shareLogin(SAME_USER_LOGIN_TOKEN);

  await expect.poll(() => screen.router.state.location.href).toBe('/');
  await expect
    .element(screen.getByText(/^You logged in as /))
    .not.toBeInTheDocument();
});
