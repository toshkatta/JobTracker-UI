import { beforeEach, expect, it } from 'vitest';

import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_PATH,
  answersAcme,
  answersJobApplications,
  pageOf,
} from '@/test/jobApplications.ts';
import {
  acceptsLogin,
  acceptsLogout,
  ACCESS_TOKEN,
  ACCESS_TOKEN_REFUSAL,
  accessTokenRefusalHeaders,
  answerProblem,
  answersCurrentUser,
  answersRefresh,
  countsLogouts,
  CURRENT_USER,
  LOGIN_ANSWER,
  logInThroughForm,
  REFRESH_REFUSAL,
  refusesRefresh,
  USER_EMAIL,
} from '@/test/logIn.ts';
import { getDiscardConfirmation } from '@/test/modals.ts';
import { answersNotes } from '@/test/notes.ts';
import {
  isAnyoneWaitingForSessionLock,
  openOtherTab,
} from '@/test/otherTab.ts';
import {
  answersEachUser,
  OTHER_USER,
  OTHER_USER_TOKEN,
  SAME_USER_LOGIN_TOKEN,
} from '@/test/otherUser.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { expectOnlyToast, getToasts } from '@/test/toasts.ts';
import { showHeaderControls } from '@/test/viewport.ts';

beforeEach(showHeaderControls);

// The test plays the other tab.

// Long enough for an answer that shows nothing to get through.
const ANSWER_SETTLE_MS = 200;

function countsRefreshes({ accessToken = ACCESS_TOKEN } = {}) {
  const counts = { refreshes: 0 };
  const handler = http.post('/api/auth/web/refresh', ({ response }) => {
    counts.refreshes += 1;
    return response(200).json({ ...LOGIN_ANSWER, accessToken });
  });
  return { handler, counts };
}

// The other User's list answers only once allowed.
function answersEachUsersList({
  answerAllowed,
}: {
  answerAllowed: Promise<void>;
}) {
  return http.get('/api/job-applications', async ({ request, response }) => {
    const isOtherUser =
      request.headers.get('Authorization') === `Bearer ${OTHER_USER_TOKEN}`;
    if (!isOtherUser) {
      return response(200).json(pageOf({ content: [ACME] }));
    }
    await answerAllowed;
    return response(200).json(
      pageOf({ content: [{ ...ACME, company: 'Globex' }] }),
    );
  });
}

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

it('waits for a refresh in another tab and uses the token it shares instead of refreshing', async () => {
  const otherTab = openOtherTab();
  const releaseSessionLock = await otherTab.holdSessionLock();
  const refresh = countsRefreshes();
  const screen = await renderRoute({
    url: '/',
    handlers: [refresh.handler, answersCurrentUser],
  });

  // Waiting long enough to show the spinner.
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
        // The other tab's token expired too, and it started refreshing first.
        releaseSessionLock = await otherTab.holdSessionLock();
        return response(401).json(ACCESS_TOKEN_REFUSAL, {
          headers: accessTokenRefusalHeaders,
        });
      }),
    ],
  });

  // The other tab holds the lock, and this one waits behind it.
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

it('says why on the login page when the session ends while a modal is open', async () => {
  const otherTab = openOtherTab();
  const screen = await renderRoute({
    url: ACME_PATH,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersAcme,
      answersNotes([]),
    ],
  });
  await screen.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect
    .element(screen.getByRole('dialog', { name: 'Edit job application' }))
    .toBeVisible();

  await otherTab.logOut();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  await expect
    .element(getToasts(screen))
    .toMatchTextContent('You were logged out in another tab.');
});

// Logging out while another tab refreshes would let that refresh finish after
// the logout and share a token that logs every tab back in.
it('waits for a refresh in another tab before logging out', async () => {
  const otherTab = openOtherTab();
  const logouts = countsLogouts();
  const screen = await renderRoute({
    url: '/',
    handlers: [answersRefresh, answersCurrentUser, logouts.handler],
  });
  await expect
    .element(screen.getByRole('banner').getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  const releaseSessionLock = await otherTab.holdSessionLock();

  await screen.getByRole('button', { name: 'Log out' }).click();

  await expect.poll(isAnyoneWaitingForSessionLock).toBe(true);
  expect(logouts.getRequestCount()).toBe(0);

  await otherTab.shareRefreshedToken(ACCESS_TOKEN);
  releaseSessionLock();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  expect(logouts.getRequestCount()).toBe(1);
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

it("closes a half-filled form and shows the other User's list when another User logs in in another tab", async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const otherTab = openOtherTab();
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersEachUser,
      answersCurrentUser,
      answersEachUsersList({ answerAllowed }),
    ],
  });
  await expect
    .element(screen.getByRole('link', { name: /^Acme/ }))
    .toBeVisible();
  await screen.getByRole('button', { name: 'New job application' }).click();
  const modal = screen.getByRole('dialog', { name: 'New job application' });
  await modal.getByRole('textbox', { name: 'Company' }).fill('Initech');

  await otherTab.shareLogin(OTHER_USER_TOKEN);

  await expect
    .element(getToasts(screen))
    .toMatchTextContent(`You logged in as ${OTHER_USER.email} in another tab.`);
  expect(modal.all()).toHaveLength(0);
  expect(getDiscardConfirmation(screen).all()).toHaveLength(0);
  expect(screen.getByRole('link', { name: /^Acme/ }).all()).toHaveLength(0);

  allowAnswer();

  await expect
    .element(screen.getByRole('link', { name: /^Globex/ }))
    .toBeVisible();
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

it('says the session expired, and keeps the page to return to, when it expires before the tab knows who logged in in another tab', async () => {
  const otherTab = openOtherTab();
  const userCheck = holdsAnswer();
  let checkCount = 0;
  let isExpired = false;
  const screen = await renderRoute({
    url: '/',
    handlers: [
      http.post('/api/auth/web/refresh', ({ response }) =>
        isExpired
          ? response.untyped(answerProblem(REFRESH_REFUSAL))
          : undefined,
      ),
      http.get('/api/users/me', async ({ request }) => {
        if (
          request.headers.get('Authorization') ===
          `Bearer ${SAME_USER_LOGIN_TOKEN}`
        ) {
          checkCount += 1;
          await userCheck.answerAllowed;
        }
        return undefined;
      }),
      http.get('/api/job-applications', ({ response }) =>
        isExpired
          ? response(401).json(ACCESS_TOKEN_REFUSAL, {
              headers: accessTokenRefusalHeaders,
            })
          : undefined,
      ),
      answersRefresh,
      answersEachUser,
      answersCurrentUser,
      answersJobApplications(pageOf({ content: [ACME] })),
    ],
  });
  await expect
    .element(screen.getByRole('link', { name: /^Acme/ }))
    .toBeVisible();
  await otherTab.shareLogin(SAME_USER_LOGIN_TOKEN);
  await expect.poll(() => checkCount).toBe(1);

  isExpired = true;
  await screen.router.navigate({ to: '/', search: { sort: 'company' } });

  await expectOnlyToast({
    screen,
    message: 'Your session expired. Log in again.',
  });
  expect(screen.router.state.location).toMatchObject({
    pathname: '/login',
    search: { returnPath: '/?sort=company' },
  });
});

it('goes home as the other User when the session ended before the tab knew they had logged in', async () => {
  const otherUserCheck = holdsAnswer();
  let checkCount = 0;
  const { screen, otherTab } = await renderLoggedOutByOtherTab({
    handlers: [
      http.get('/api/users/me', async ({ request }) => {
        const authorization = request.headers.get('Authorization');
        if (authorization === `Bearer ${OTHER_USER_TOKEN}`) {
          checkCount += 1;
          await otherUserCheck.answerAllowed;
        }
        return undefined;
      }),
      answersJobApplications(pageOf({ content: [ACME] })),
    ],
  });
  await otherTab.shareLogin(OTHER_USER_TOKEN);
  await expect.poll(() => checkCount).toBe(1);
  await otherTab.logOut();
  otherUserCheck.allowAnswer();
  await new Promise((resolve) => setTimeout(resolve, ANSWER_SETTLE_MS));

  await otherTab.shareLogin(OTHER_USER_TOKEN);

  await expectOnlyToast({
    screen,
    message: `You logged in as ${OTHER_USER.email} in another tab.`,
  });
  expect(screen.router.state.location.href).toBe('/');
});
