import { beforeEach, expect, it } from 'vitest';

import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  acceptsLogout,
  answerAccessTokenRefusal,
  answerProblem,
  answersRefresh,
  CURRENT_USER,
  REFRESH_REFUSAL,
  USER_EMAIL,
} from '@/test/logIn.ts';
import { OTHER_USER_TOKEN, SAME_USER_LOGIN_TOKEN } from '@/test/otherUser.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { expectOnlyToast, expectToast } from '@/test/toasts.ts';
import {
  getSignedInAs,
  openTabWithHeldChecks,
  OTHER_USER_MESSAGE,
  renderWithHeldChecks,
  settleRequests,
} from '@/test/userChecks.ts';
import { showHeaderControls } from '@/test/viewport.ts';

beforeEach(showHeaderControls);

// The session ends while the tab asks whose a login from another tab is.

type Screen = Awaited<ReturnType<typeof renderRoute>>;
type HeldTab = Awaited<ReturnType<typeof renderWithHeldChecks>>;

const RETURN_PATH = '/?status=interview';
const RETURN_PATH_SEARCH = `returnPath=${encodeURIComponent(RETURN_PATH)}`;
const LOGGED_OUT_MESSAGE = 'You were logged out in another tab.';
const EXPIRED_MESSAGE = 'Your session expired. Log in again.';

const sessionEnds = [
  {
    end: 'a logout in another tab',
    endSession: ({ otherTab }: HeldTab) => otherTab.logOut(),
    message: LOGGED_OUT_MESSAGE,
    search: { returnPath: '/?sort=company' },
  },
  {
    end: '"Log out"',
    endSession: ({ screen }: HeldTab) =>
      screen.getByRole('button', { name: 'Log out' }).click(),
    message: undefined,
    search: {},
  },
  {
    end: 'expiring',
    endSession: ({ checks }: HeldTab) => {
      checks.answerCheck(SAME_USER_LOGIN_TOKEN);
    },
    message: EXPIRED_MESSAGE,
    search: { returnPath: '/?sort=company' },
  },
];

const sessionEndsAfterLogins = sessionEnds.flatMap((sessionEnd) => [
  { ...sessionEnd, logins: 'one login', tokens: [SAME_USER_LOGIN_TOKEN] },
  {
    ...sessionEnd,
    logins: 'two logins',
    tokens: [OTHER_USER_TOKEN, SAME_USER_LOGIN_TOKEN],
  },
]);

const formPages = [
  { page: 'login', path: '/login', heading: 'Log in' },
  { page: 'register', path: '/register', heading: 'Create an account' },
];

function getLoginHeading(screen: Screen) {
  return screen.getByRole('heading', { level: 1, name: 'Log in' });
}

// Every refresh but the start-up's is refused, as once the cookie is no good.
function refusesLaterRefreshes() {
  let refreshCount = 0;
  return http.post('/api/auth/web/refresh', ({ response }) => {
    refreshCount += 1;
    return refreshCount === 1
      ? undefined
      : response.untyped(answerProblem(REFRESH_REFUSAL));
  });
}

it.for(sessionEndsAfterLogins)(
  'stays logged out, and sends nothing that waited, when $end ends the session after $logins',
  async ({ endSession, message, search, tokens }) => {
    const heldTab = await renderWithHeldChecks({
      checkAnswers: { [SAME_USER_LOGIN_TOKEN]: answerAccessTokenRefusal },
      handlers: [refusesLaterRefreshes(), acceptsLogout],
    });
    const { screen, api, checks, logInElsewhere } = heldTab;
    await expect
      .element(screen.getByRole('link', { name: /^Acme/ }))
      .toBeVisible();
    for (const token of tokens) {
      await logInElsewhere(token);
    }
    await screen.router.navigate({ to: '/', search: { sort: 'company' } });
    api.forgetRequests();

    await endSession(heldTab);
    await expect.element(getLoginHeading(screen)).toBeVisible();
    tokens.forEach(checks.answerCheck);

    await expectToast({ screen, message });
    expect(screen.router.state.location).toMatchObject({
      pathname: '/login',
      search,
    });
    expect(
      api
        .getRequests()
        .filter(({ request }) => !request.startsWith('POST /api/auth/')),
    ).toEqual([]);
  },
);

it.for(formPages)(
  'keeps the page to return to when a logout in another tab ends a session the $page page is asking about',
  async ({ path, heading }) => {
    const { otherTab, handlers, logInElsewhere } = openTabWithHeldChecks();
    const screen = await renderRoute({
      url: `${path}?${RETURN_PATH_SEARCH}`,
      handlers,
    });
    await expect
      .element(screen.getByRole('heading', { level: 1, name: heading }))
      .toBeVisible();
    await logInElsewhere(SAME_USER_LOGIN_TOKEN);

    await otherTab.logOut();

    await expectOnlyToast({ screen, message: LOGGED_OUT_MESSAGE });
    await expect.element(getLoginHeading(screen)).toBeVisible();
    expect(screen.router.state.location).toMatchObject({
      pathname: '/login',
      search: { returnPath: RETURN_PATH },
    });
  },
);

it.for(formPages)(
  'keeps the page to return to when a session the $page page is asking about has expired',
  async ({ path, heading }) => {
    const { checks, handlers, logInElsewhere } = openTabWithHeldChecks({
      checkAnswers: { [SAME_USER_LOGIN_TOKEN]: answerAccessTokenRefusal },
    });
    const screen = await renderRoute({
      url: `${path}?${RETURN_PATH_SEARCH}`,
      handlers,
    });
    await expect
      .element(screen.getByRole('heading', { level: 1, name: heading }))
      .toBeVisible();
    await logInElsewhere(SAME_USER_LOGIN_TOKEN);

    checks.answerCheck(SAME_USER_LOGIN_TOKEN);

    await expectOnlyToast({ screen, message: EXPIRED_MESSAGE });
    expect(screen.router.state.location).toMatchObject({
      pathname: '/login',
      search: { returnPath: RETURN_PATH },
    });
  },
);

it('keeps the page to return to when the session ends while the login page waits to open another', async () => {
  const { otherTab, api, handlers, logInElsewhere } = openTabWithHeldChecks();
  const screen = await renderRoute({
    url: `/login?${RETURN_PATH_SEARCH}`,
    handlers,
  });
  await expect.element(getLoginHeading(screen)).toBeVisible();
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);
  api.forgetRequests();
  // The API is asked for nothing, so home waits.
  void screen.router.navigate({ to: '/', search: { sort: 'company' } });
  await expect.poll(() => screen.router.state.status).toBe('pending');

  await otherTab.logOut();

  await expectOnlyToast({ screen, message: LOGGED_OUT_MESSAGE });
  await expect.element(getLoginHeading(screen)).toBeVisible();
  expect(screen.router.state.location.search).toEqual({
    returnPath: RETURN_PATH,
  });
  expect(api.getRequests()).toEqual([]);
});

it('goes to log in when the User logs out in another tab before the start-up knew who was logged in', async () => {
  const startUp = holdsAnswer();
  let startUpRequestCount = 0;
  const { otherTab, handlers, logInElsewhere } = openTabWithHeldChecks();
  const screen = await renderRoute({
    url: RETURN_PATH,
    handlers: [
      ...handlers,
      answersRefresh,
      http.get('/api/users/me', async ({ response }) => {
        startUpRequestCount += 1;
        await startUp.answerAllowed;
        return response(200).json(CURRENT_USER);
      }),
    ],
  });
  await expect.poll(() => startUpRequestCount).toBe(1);
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);

  await otherTab.logOut();

  await expect.element(getLoginHeading(screen)).toBeVisible();
  await expectOnlyToast({ screen, message: LOGGED_OUT_MESSAGE });
});

it('still knows the same User when the answer about another one comes after that session ended and the next began', async () => {
  const { screen, otherTab, checks, logInElsewhere } =
    await renderWithHeldChecks({ url: RETURN_PATH });
  await logInElsewhere(OTHER_USER_TOKEN);
  await otherTab.logOut();
  await expectOnlyToast({ screen, message: LOGGED_OUT_MESSAGE });
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);

  checks.answerCheck(OTHER_USER_TOKEN);
  await settleRequests();
  expect(screen.getByText(OTHER_USER_MESSAGE).all()).toHaveLength(0);
  await expect.element(getLoginHeading(screen)).toBeVisible();
  checks.answerCheck(SAME_USER_LOGIN_TOKEN);

  await expect
    .element(getSignedInAs({ screen, email: USER_EMAIL }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe(RETURN_PATH);
  expect(screen.getByText(OTHER_USER_MESSAGE).all()).toHaveLength(0);
});
