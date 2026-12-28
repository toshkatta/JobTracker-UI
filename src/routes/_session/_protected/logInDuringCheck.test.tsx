import { beforeEach, expect, it } from 'vitest';

import { answerServerError } from '@/test/deleteAcme.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_PATH,
  answersJobApplications,
  GLOBEX,
  LIST_HEADING,
  pageOf,
} from '@/test/jobApplications.ts';
import {
  acceptsLogin,
  ACCESS_TOKEN,
  answersCurrentUser,
  answersRefresh,
  CURRENT_USER,
  LOGIN_ANSWER,
  logInThroughForm,
  USER_EMAIL,
} from '@/test/logIn.ts';
import { isAnyoneWaitingForSessionLock } from '@/test/otherTab.ts';
import {
  OTHER_USER,
  OTHER_USER_TOKEN,
  SAME_USER_LOGIN_TOKEN,
} from '@/test/otherUser.ts';
import { acceptsRegister, registerThroughForm } from '@/test/register.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { expectNoToast, expectOnlyToast } from '@/test/toasts.ts';
import {
  answerUser,
  getSignedInAs,
  openTabWithHeldChecks,
  OTHER_USER_MESSAGE,
  renderWithHeldChecks,
  settleRequests,
} from '@/test/userChecks.ts';
import { showHeaderControls } from '@/test/viewport.ts';

beforeEach(showHeaderControls);

type Screen = Awaited<ReturnType<typeof renderRoute>>;

const OWN_LOGIN_TOKEN = 'access-token-from-login-here';
const RETURN_PATH = '/?status=interview';

const ownLogins = [
  { how: 'the login form', path: '/login', logIn: logInThroughForm },
  { how: 'registering', path: '/register', logIn: registerThroughForm },
];

async function renderFormPage({ path }: { path: string }) {
  const heldTab = openTabWithHeldChecks();
  const screen = await renderRoute({
    url: `${path}?returnPath=${encodeURIComponent(RETURN_PATH)}`,
    handlers: [
      ...heldTab.handlers,
      acceptsRegister,
      acceptsLogin,
      answersCurrentUser,
      answersJobApplications(pageOf({ content: [ACME] })),
    ],
  });
  await expect
    .element(screen.getByRole('textbox', { name: 'Email' }))
    .toBeVisible();
  return { ...heldTab, screen };
}

async function expectLoggedInHere(screen: Screen) {
  await expect
    .element(getSignedInAs({ screen, email: USER_EMAIL }))
    .toBeVisible();
  await expect
    .element(screen.getByRole('link', { name: /^Acme/ }))
    .toBeVisible();
  await expectNoToast(screen);
  expect(screen.router.state.location.href).toBe(RETURN_PATH);
}

it.for(ownLogins)(
  'ends up as the User who logged in here, with $how, while another one in another tab was being checked',
  async ({ path, logIn }) => {
    const { screen, api, checks, logInElsewhere } = await renderFormPage({
      path,
    });
    await logInElsewhere(OTHER_USER_TOKEN);

    await logIn({ screen });
    await expectLoggedInHere(screen);
    checks.answerCheck(OTHER_USER_TOKEN);

    await expectLoggedInHere(screen);
    expect(
      api
        .getRequests()
        .filter(({ request }) => request.startsWith('GET /api/job-app'))
        .map(({ token }) => token),
    ).toEqual([ACCESS_TOKEN]);
  },
);

it.for(ownLogins)(
  'ends up as the User who logged in here, with $how, when the answer about another one came first',
  async ({ path, logIn }) => {
    const { screen, otherTab, api, checks, logInElsewhere } =
      await renderFormPage({ path });
    const releaseSessionLock = await otherTab.holdSessionLock();
    await logIn({ screen });
    await logInElsewhere(OTHER_USER_TOKEN);
    checks.answerCheck(OTHER_USER_TOKEN);
    await expectOnlyToast({ screen, message: OTHER_USER_MESSAGE });
    api.forgetRequests();

    releaseSessionLock();

    await expectLoggedInHere(screen);
    expect(
      getSignedInAs({ screen, email: OTHER_USER.email }).all(),
    ).toHaveLength(0);
    expect(
      api
        .getRequests()
        .filter(({ token }) => token !== undefined && token !== ACCESS_TOKEN),
    ).toEqual([]);
  },
);

it.for([
  { when: 'before', isStartUpAnsweredFirst: true },
  { when: 'after', isStartUpAnsweredFirst: false },
])(
  "follows a login in another tab when the start-up's own answer comes $when its check's",
  async ({ isStartUpAnsweredFirst }) => {
    const startUp = holdsAnswer();
    let startUpRequestCount = 0;
    const heldTab = openTabWithHeldChecks();
    const { api, checks, logInElsewhere } = heldTab;
    const screen = await renderRoute({
      url: RETURN_PATH,
      handlers: [
        ...heldTab.handlers,
        answersRefresh,
        http.get('/api/users/me', async ({ response }) => {
          startUpRequestCount += 1;
          await startUp.answerAllowed;
          return response(200).json(CURRENT_USER);
        }),
        answersJobApplications(pageOf({ content: [ACME] })),
      ],
    });
    await expect.poll(() => startUpRequestCount).toBe(1);
    await logInElsewhere(OTHER_USER_TOKEN);
    api.forgetRequests();

    if (isStartUpAnsweredFirst) {
      startUp.allowAnswer();
      await settleRequests();
      expect(getSignedInAs({ screen, email: USER_EMAIL }).all()).toHaveLength(
        0,
      );
      expect(api.getRequests()).toEqual([]);
    }
    checks.answerCheck(OTHER_USER_TOKEN);
    await expectOnlyToast({ screen, message: OTHER_USER_MESSAGE });
    startUp.allowAnswer();

    await expectOnlyToast({ screen, message: OTHER_USER_MESSAGE });
    await expect
      .element(getSignedInAs({ screen, email: OTHER_USER.email }))
      .toBeVisible();
    await expect
      .element(screen.getByRole('link', { name: /^Acme/ }))
      .toBeVisible();
    expect(screen.router.state.location.href).toBe('/');
    expect(
      api.getRequests().filter(({ token }) => token !== OTHER_USER_TOKEN),
    ).toEqual([]);
  },
);

it('shows home when the check of a login fails before the start-up knew who was logged in', async () => {
  const startUp = holdsAnswer();
  let startUpRequestCount = 0;
  let checkCount = 0;
  const { checks, handlers, logInElsewhere } = openTabWithHeldChecks({
    checkAnswers: {
      [OTHER_USER_TOKEN]: () => {
        checkCount += 1;
        return checkCount === 1 ? answerServerError() : answerUser(OTHER_USER);
      },
    },
  });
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
      answersJobApplications(pageOf({ content: [ACME] })),
    ],
  });
  await expect.poll(() => startUpRequestCount).toBe(1);
  await logInElsewhere(OTHER_USER_TOKEN);

  checks.answerCheck(OTHER_USER_TOKEN);

  await expect
    .element(getSignedInAs({ screen, email: OTHER_USER.email }))
    .toBeVisible();
  await expect
    .element(screen.getByRole('link', { name: /^Acme/ }))
    .toBeVisible();
  await expectNoToast(screen);
  expect(screen.router.state.location.href).toBe('/');
});

it.for([
  {
    user: 'the same User',
    token: SAME_USER_LOGIN_TOKEN,
    email: USER_EMAIL,
  },
  {
    user: 'another User',
    token: OTHER_USER_TOKEN,
    email: OTHER_USER.email,
  },
])(
  'asks for nothing on the login page either until it knows $user logged in in another tab',
  async ({ token, email }) => {
    const { screen, otherTab, api, checks, logInElsewhere } =
      await renderWithHeldChecks();
    await otherTab.logOut();
    await expect
      .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
      .toBeVisible();
    await logInElsewhere(token);
    api.forgetRequests();

    void screen.router.navigate({ to: '/' });
    await settleRequests();
    expect(api.getRequests()).toEqual([]);
    checks.answerCheck(token);

    await expect
      .element(screen.getByRole('heading', LIST_HEADING))
      .toBeVisible();
    await expect.element(getSignedInAs({ screen, email })).toBeVisible();
  },
);

it('stays on the page it is opening when a login comes in before the start-up has asked for anything', async () => {
  const { otherTab, api, checks, handlers } = openTabWithHeldChecks();
  const releaseSessionLock = await otherTab.holdSessionLock();
  const screen = await renderRoute({
    url: RETURN_PATH,
    handlers: [
      ...handlers,
      answersJobApplications(pageOf({ content: [ACME] })),
    ],
  });
  await expect.poll(isAnyoneWaitingForSessionLock).toBe(true);
  await otherTab.shareLogin(OTHER_USER_TOKEN);
  releaseSessionLock();
  await expect.poll(() => checks.getRequestCount(OTHER_USER_TOKEN)).toBe(1);
  await settleRequests();
  expect(api.getRequests()).toHaveLength(1);
  checks.answerCheck(OTHER_USER_TOKEN);

  await expect
    .element(getSignedInAs({ screen, email: OTHER_USER.email }))
    .toBeVisible();
  await expectNoToast(screen);
  expect(screen.router.state.location.href).toBe(RETURN_PATH);
});

it("never shows the last User's page, loaded before the start-up knew them, to another User", async () => {
  const startUp = holdsAnswer();
  const { checks, api, handlers, logInElsewhere } = openTabWithHeldChecks();
  const screen = await renderRoute({
    url: ACME_PATH,
    handlers: [
      ...handlers,
      answersRefresh,
      http.get('/api/users/me', async ({ response }) => {
        await startUp.answerAllowed;
        return response(200).json(CURRENT_USER);
      }),
      http.get('/api/job-applications/{id}', ({ request, response }) =>
        request.headers.get('Authorization') === `Bearer ${ACCESS_TOKEN}`
          ? response(200).json(ACME)
          : response.untyped(answerServerError()),
      ),
      answersJobApplications(pageOf({ content: [GLOBEX] })),
    ],
  });
  await expect
    .poll(() => api.getRequests().map(({ request }) => request))
    .toContain(`GET /api${ACME_PATH}`);
  await settleRequests();
  await logInElsewhere(OTHER_USER_TOKEN);
  checks.answerCheck(OTHER_USER_TOKEN);
  await expectOnlyToast({ screen, message: OTHER_USER_MESSAGE });
  api.forgetRequests();

  await screen.router.navigate({ to: ACME_PATH });

  await expect
    .poll(() => api.getRequests().map(({ request }) => request))
    .toContain(`GET /api${ACME_PATH}`);
  await settleRequests();
  expect(
    screen.getByRole('heading', { level: 1, name: 'Acme' }).all(),
  ).toHaveLength(0);
});

it('takes a login in another tab for another User when it does not know yet who logged in here', async () => {
  const ownCheck = holdsAnswer();
  const { screen, otherTab, checks, logInElsewhere } =
    await renderWithHeldChecks({
      url: RETURN_PATH,
      handlers: [
        http.post('/api/auth/web/login', ({ response }) =>
          response(200).json({ ...LOGIN_ANSWER, accessToken: OWN_LOGIN_TOKEN }),
        ),
        http.get('/api/users/me', async ({ request, response }) => {
          if (
            request.headers.get('Authorization') !== `Bearer ${OWN_LOGIN_TOKEN}`
          ) {
            return undefined;
          }
          await ownCheck.answerAllowed;
          return response(200).json(OTHER_USER);
        }),
      ],
    });
  await otherTab.logOut();
  await logInThroughForm({ screen });
  await expect
    .poll(() => otherTab.receivedTokens({ type: 'loggedIn' }))
    .toEqual([OWN_LOGIN_TOKEN]);

  await logInElsewhere(SAME_USER_LOGIN_TOKEN);
  checks.answerCheck(SAME_USER_LOGIN_TOKEN);

  await expectOnlyToast({
    screen,
    message: `You logged in as ${USER_EMAIL} in another tab.`,
  });
  expect(screen.router.state.location.href).toBe('/');
});
