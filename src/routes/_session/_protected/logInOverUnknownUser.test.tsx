import { beforeEach, expect, it } from 'vitest';

import { answerServerError } from '@/test/deleteAcme.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_NOT_FOUND,
  ACME_PATH,
  answersJobApplications,
  GLOBEX,
  pageOf,
} from '@/test/jobApplications.ts';
import {
  answerAccessTokenRefusal,
  answerProblem,
  CURRENT_USER,
  LOGIN_ANSWER,
  logInThroughForm,
  refusesLaterRefreshes,
} from '@/test/logIn.ts';
import { isAnyoneWaitingForSessionLock } from '@/test/otherTab.ts';
import { OTHER_USER, SAME_USER_LOGIN_TOKEN } from '@/test/otherUser.ts';
import { acceptsRegister, registerThroughForm } from '@/test/register.ts';
import type { renderRoute } from '@/test/renderRoute.tsx';
import { expectNoToast, expectOnlyToast } from '@/test/toasts.ts';
import {
  answerUser,
  getSignedInAs,
  LOGGED_OUT_MESSAGE,
  renderWithHeldChecks,
  settleRequests,
} from '@/test/userChecks.ts';
import { showHeaderControls } from '@/test/viewport.ts';

beforeEach(showHeaderControls);

// The second User's login here waits while the first one logs in in another tab,
// and this tab can't find out who that is.

type Screen = Awaited<ReturnType<typeof renderRoute>>;
type Answers = {
  // The check of the first User fails; this answers the retry.
  answerFirstUser?: () => Response;
  answerFirstUsersAcme?: () => Response;
  answerSecondUser?: () => Response;
  answerSecondUsersAcme?: () => Response;
};
type LoginHere = {
  logIn: (options: { screen: Screen }) => Promise<void>;
  // From home, back to the first User's Job Application.
  pagesBack: number;
};

const FIRST_USER_TOKEN = SAME_USER_LOGIN_TOKEN;
const SECOND_USER_TOKEN = 'access-token-from-login-here';
const THIRD_USER_TOKEN = 'access-token-for-third-user';
const THIRD_USER = {
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a3f',
  email: 'third-user@example.com',
};
const MISSING_MESSAGE =
  "Couldn't find that job application. It may have been deleted.";
const ACME_REQUEST = `GET /api${ACME_PATH}`;

const loginForm = { logIn: logInThroughForm, pagesBack: 2 };
const registering = { logIn: registerFromLoginPage, pagesBack: 3 };

async function registerFromLoginPage({ screen }: { screen: Screen }) {
  await screen.getByRole('link', { name: 'Create an account' }).click();
  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Create an account' }),
    )
    .toBeVisible();
  await registerThroughForm({ screen });
}

function getAcmeHeading(screen: Screen) {
  return screen.getByRole('heading', { level: 1, name: 'Acme' });
}

// Leaves the tab on home, with the second User's login waiting and the retry of
// the first User's check unanswered.
async function renderWithLoginWaiting({
  answerFirstUser = () => answerUser(CURRENT_USER),
  answerFirstUsersAcme = () => Response.json(ACME),
  answerSecondUser = () => answerUser(OTHER_USER),
  answerSecondUsersAcme = () => answerProblem(ACME_NOT_FOUND),
  logIn = logInThroughForm,
}: Answers & Partial<Pick<LoginHere, 'logIn'>> = {}) {
  const firstUser = holdsAnswer();
  const firstUsersAcme = holdsAnswer();
  const secondUsersAcme = holdsAnswer();
  let firstUserAnswerCount = 0;
  const heldTab = await renderWithHeldChecks({
    url: ACME_PATH,
    checkAnswers: {
      [FIRST_USER_TOKEN]: async () => {
        firstUserAnswerCount += 1;
        if (firstUserAnswerCount === 1) {
          return answerServerError();
        }
        await firstUser.answerAllowed;
        return answerFirstUser();
      },
      [SECOND_USER_TOKEN]: answerSecondUser,
      [THIRD_USER_TOKEN]: () => answerUser(THIRD_USER),
    },
    handlers: [
      refusesLaterRefreshes(),
      acceptsRegister,
      http.post('/api/auth/web/login', ({ response }) =>
        response(200).json({ ...LOGIN_ANSWER, accessToken: SECOND_USER_TOKEN }),
      ),
      http.get('/api/job-applications/{id}', async ({ request, response }) => {
        const authorization = request.headers.get('Authorization');
        if (authorization === `Bearer ${FIRST_USER_TOKEN}`) {
          await firstUsersAcme.answerAllowed;
          return response.untyped(answerFirstUsersAcme());
        }
        if (authorization === `Bearer ${SECOND_USER_TOKEN}`) {
          await secondUsersAcme.answerAllowed;
          return response.untyped(answerSecondUsersAcme());
        }
        return response(200).json(ACME);
      }),
      answersJobApplications(pageOf({ content: [GLOBEX] })),
    ],
  });
  const { screen, otherTab, api, checks, logInElsewhere } = heldTab;
  await expect.element(getAcmeHeading(screen)).toBeVisible();
  await otherTab.logOut();
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  const releaseSessionLock = await otherTab.holdSessionLock();
  await logIn({ screen });
  await expect.poll(isAnyoneWaitingForSessionLock).toBe(true);
  await logInElsewhere(FIRST_USER_TOKEN);
  checks.answerCheck(FIRST_USER_TOKEN);
  await expect.poll(() => checks.getRequestCount(FIRST_USER_TOKEN)).toBe(2);
  await expect.poll(() => screen.router.state.location.href).toBe('/');

  async function answerLogin() {
    releaseSessionLock();
    await expect
      .poll(() => otherTab.receivedTokens({ type: 'loggedIn' }))
      .toContain(SECOND_USER_TOKEN);
  }
  // For when the order of these answers isn't what the test is about.
  async function answerLoginThenFirstUser() {
    firstUsersAcme.allowAnswer();
    await settleRequests();
    await answerLogin();
    firstUser.allowAnswer();
  }
  function getAcmeRequestTokens() {
    return api
      .getRequests()
      .filter(({ request }) => request === ACME_REQUEST)
      .map(({ token }) => token);
  }
  return {
    ...heldTab,
    answerLogin,
    answerLoginThenFirstUser,
    getAcmeRequestTokens,
    answers: { firstUser, firstUsersAcme, secondUsersAcme },
  };
}

// Then goes back to the first User's Job Application, which is asked for with
// their token.
async function renderWithAcmeOpened({
  pagesBack = loginForm.pagesBack,
  ...options
}: Answers & Partial<LoginHere> = {}) {
  const waitingTab = await renderWithLoginWaiting(options);
  const { screen, getAcmeRequestTokens } = waitingTab;
  screen.router.history.go(-pagesBack);
  await expect.poll(getAcmeRequestTokens).toContain(FIRST_USER_TOKEN);
  return waitingTab;
}

async function expectSignedInAsSecondUser(screen: Screen) {
  await expect
    .element(getSignedInAs({ screen, email: OTHER_USER.email }))
    .toBeVisible();
}

// Only the list's answer renders it, so the page has loaded.
async function expectGlobexListed(screen: Screen) {
  await expect
    .element(screen.getByRole('link', { name: /^Globex/ }))
    .toBeVisible();
}

function getErrorHeading(screen: Screen) {
  return screen.getByRole('heading', {
    level: 1,
    name: 'Something went wrong',
  });
}

type WaitingTab = Awaited<ReturnType<typeof renderWithLoginWaiting>>;

it.for([
  { how: 'the login form', ...loginForm, isAnsweredBefore: true },
  { how: 'the login form', ...loginForm, isAnsweredBefore: false },
  { how: 'registering', ...registering, isAnsweredBefore: true },
  { how: 'registering', ...registering, isAnsweredBefore: false },
])(
  "never shows the first User's Job Application to the second, who logged in here with $how (answered before the login: $isAnsweredBefore)",
  async ({ logIn, pagesBack, isAnsweredBefore }) => {
    const { screen, checks, answers, answerLogin, getAcmeRequestTokens } =
      await renderWithAcmeOpened({ logIn, pagesBack });
    if (isAnsweredBefore) {
      answers.firstUsersAcme.allowAnswer();
      await settleRequests();
    }

    await answerLogin();
    checks.answerCheck(SECOND_USER_TOKEN);
    answers.firstUser.allowAnswer();
    await expectSignedInAsSecondUser(screen);
    expect(getAcmeHeading(screen).all()).toHaveLength(0);
    answers.firstUsersAcme.allowAnswer();
    await settleRequests();

    expect(getAcmeHeading(screen).all()).toHaveLength(0);
    expect(getAcmeRequestTokens()).toContain(SECOND_USER_TOKEN);
  },
);

it.for([
  { answer: 'succeeded', answerFirstUser: () => answerUser(CURRENT_USER) },
  { answer: 'failed', answerFirstUser: answerServerError },
])(
  'shows who logged in here at once, and still does once the request about the first User has $answer',
  async ({ answerFirstUser }) => {
    const { screen, checks, answers, answerLogin } =
      await renderWithLoginWaiting({ answerFirstUser });
    checks.answerCheck(SECOND_USER_TOKEN);
    // The form goes back to Acme. It isn't the second User's, so they land on
    // the list.
    answers.secondUsersAcme.allowAnswer();

    await answerLogin();

    await expectSignedInAsSecondUser(screen);
    await expectGlobexListed(screen);
    answers.firstUser.allowAnswer();
    await settleRequests();
    await expectSignedInAsSecondUser(screen);
    await expectGlobexListed(screen);
  },
);

it('shows the second User their page when the first could not be loaded', async () => {
  const { screen, checks, answers, answerLogin } = await renderWithLoginWaiting(
    { answerFirstUser: answerServerError },
  );
  checks.answerCheck(SECOND_USER_TOKEN);
  // The form goes back to Acme, which isn't the second User's.
  answers.secondUsersAcme.allowAnswer();
  answers.firstUser.allowAnswer();
  await expect.element(getErrorHeading(screen)).toBeVisible();

  await answerLogin();

  await expectSignedInAsSecondUser(screen);
  await expectGlobexListed(screen);
});

it("leaves for the list when the Job Application isn't the second User's", async () => {
  const { screen, checks, answers, answerLoginThenFirstUser } =
    await renderWithAcmeOpened();
  await answerLoginThenFirstUser();
  checks.answerCheck(SECOND_USER_TOKEN);
  answers.secondUsersAcme.allowAnswer();

  await expectOnlyToast({ screen, message: MISSING_MESSAGE });
  await expectGlobexListed(screen);
  await expectSignedInAsSecondUser(screen);
});

it.for([
  {
    failure: 'fails',
    answerSecondUsersAcme: answerServerError,
    message: "Couldn't load this job application.",
  },
  {
    failure: 'gets no answer',
    answerSecondUsersAcme: () => Response.error(),
    message: "Can't reach the server. Check your connection.",
  },
])(
  "says so when the second User's own request for the Job Application $failure",
  async ({ answerSecondUsersAcme, message }) => {
    const { screen, checks, answers, answerLoginThenFirstUser } =
      await renderWithAcmeOpened({ answerSecondUsersAcme });
    await answerLoginThenFirstUser();
    checks.answerCheck(SECOND_USER_TOKEN);
    answers.secondUsersAcme.allowAnswer();

    await expectSignedInAsSecondUser(screen);
    await expect
      .element(screen.getByText(message, { exact: true }))
      .toBeVisible();
    await expect
      .element(screen.getByRole('button', { name: 'Try again' }))
      .toBeVisible();
    expect(getAcmeHeading(screen).all()).toHaveLength(0);
  },
);

it('shows the error screen when the request for the second User fails', async () => {
  const { screen, checks, answerLoginThenFirstUser } =
    await renderWithAcmeOpened({ answerSecondUser: answerServerError });
  await answerLoginThenFirstUser();
  checks.answerCheck(SECOND_USER_TOKEN);

  await expect.element(getErrorHeading(screen)).toBeVisible();
});

it("takes the first User's toast away when the second logs in here", async () => {
  const { screen, checks, answers, answerLoginThenFirstUser } =
    await renderWithAcmeOpened({
      answerFirstUsersAcme: () => answerProblem(ACME_NOT_FOUND),
    });
  answers.firstUsersAcme.allowAnswer();
  await expectOnlyToast({ screen, message: MISSING_MESSAGE });

  await answerLoginThenFirstUser();
  checks.answerCheck(SECOND_USER_TOKEN);

  await expectSignedInAsSecondUser(screen);
  // The second User's own answer, still held, raises the same toast.
  await expectNoToast(screen);
});

it.for([
  {
    end: 'a logout in another tab',
    answerSecondUser: () => answerUser(OTHER_USER),
    endSession: ({ otherTab }: WaitingTab) => otherTab.logOut(),
    message: LOGGED_OUT_MESSAGE,
  },
  {
    end: 'expiring',
    answerSecondUser: answerAccessTokenRefusal,
    endSession: ({ checks }: WaitingTab) => {
      checks.answerCheck(SECOND_USER_TOKEN);
    },
    message: 'Your session expired. Log in again.',
  },
])(
  'goes to the login page when $end ends the session before the second User is known',
  async ({ answerSecondUser, endSession, message }) => {
    const waitingTab = await renderWithAcmeOpened({ answerSecondUser });
    const { screen, checks, answerLoginThenFirstUser } = waitingTab;
    await answerLoginThenFirstUser();
    await expect.poll(() => checks.getRequestCount(SECOND_USER_TOKEN)).toBe(1);

    await endSession(waitingTab);
    // After a logout, a late answer, which must change nothing.
    checks.answerCheck(SECOND_USER_TOKEN);

    await expectOnlyToast({ screen, message });
    await expect
      .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
      .toBeVisible();
  },
);

it('goes home as a third User who logs in in another tab before the second is known', async () => {
  const { screen, checks, answerLoginThenFirstUser, logInElsewhere } =
    await renderWithAcmeOpened();
  await answerLoginThenFirstUser();
  await expect.poll(() => checks.getRequestCount(SECOND_USER_TOKEN)).toBe(1);

  await logInElsewhere(THIRD_USER_TOKEN);
  checks.answerCheck(THIRD_USER_TOKEN);
  await expectOnlyToast({
    screen,
    message: `You logged in as ${THIRD_USER.email} in another tab.`,
  });
  checks.answerCheck(SECOND_USER_TOKEN);
  await settleRequests();

  await expect
    .element(getSignedInAs({ screen, email: THIRD_USER.email }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});
