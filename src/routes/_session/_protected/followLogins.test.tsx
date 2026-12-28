import { beforeEach, expect, it } from 'vitest';

import {
  answerServerError,
  DELETED_MESSAGE,
  deleteJobApplication,
  holdsAcmeDelete,
} from '@/test/deleteAcme.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME_PATH,
  answersAcme,
  GLOBEX,
  LIST_HEADING,
  pageOf,
} from '@/test/jobApplications.ts';
import {
  ACCESS_TOKEN,
  answerAccessTokenRefusal,
  CURRENT_USER,
  USER_EMAIL,
} from '@/test/logIn.ts';
import { answersNotes, INTERVIEW_NOTE, NOTES_PATH } from '@/test/notes.ts';
import {
  OTHER_USER,
  OTHER_USER_TOKEN,
  SAME_USER_LOGIN_TOKEN,
} from '@/test/otherUser.ts';
import type { renderRoute } from '@/test/renderRoute.tsx';
import { expectNoToast, expectOnlyToast, expectToast } from '@/test/toasts.ts';
import {
  answerUser,
  getSignedInAs,
  OTHER_USER_MESSAGE,
  renderWithHeldChecks,
  settleRequests,
} from '@/test/userChecks.ts';
import { showHeaderControls } from '@/test/viewport.ts';

beforeEach(showHeaderControls);

// The test plays the other tab, and holds the answers to whose its logins are.

type Screen = Awaited<ReturnType<typeof renderRoute>>;
type HeldTab = Awaited<ReturnType<typeof renderWithHeldChecks>>;

const REFRESHED_TOKEN = 'access-token-refreshed-in-another-tab';
const HALF_WRITTEN_NOTE = 'Half a thou';

const acmePageHandlers = [
  http.delete('/api/job-applications/{id}', ({ response }) =>
    response(204).empty(),
  ),
  http.post(NOTES_PATH, ({ response }) => response(201).json(INTERVIEW_NOTE)),
  answersAcme,
  answersNotes([]),
];

// In each case the tab treats the login as another User's.
const strangers = [
  {
    stranger: 'another User logged in',
    token: OTHER_USER_TOKEN,
    checkAnswers: undefined,
    message: OTHER_USER_MESSAGE,
  },
  {
    stranger: 'the check failed',
    token: SAME_USER_LOGIN_TOKEN,
    checkAnswers: { [SAME_USER_LOGIN_TOKEN]: answerServerError },
    message: undefined,
  },
  {
    stranger: 'the check got no answer',
    token: SAME_USER_LOGIN_TOKEN,
    checkAnswers: { [SAME_USER_LOGIN_TOKEN]: () => Response.error() },
    message: undefined,
  },
];

// Another User's list shows Globex, so the last one's Acme can't pass for it.
const answersOtherUsersList = http.get(
  '/api/job-applications',
  ({ request, response }) =>
    request.headers.get('Authorization') === `Bearer ${OTHER_USER_TOKEN}`
      ? response(200).json(pageOf({ content: [GLOBEX] }))
      : undefined,
);

const actionsOnAcme = [
  {
    action: 'delete',
    act: deleteJobApplication,
    request: `DELETE /api${ACME_PATH}`,
    message: DELETED_MESSAGE,
  },
  {
    action: 'new Note',
    act: addNote,
    request: `POST /api${ACME_PATH}/notes`,
    message: 'Note added',
  },
];

const strangersDuringActions = actionsOnAcme.flatMap((action) =>
  strangers.map((stranger) => ({
    ...stranger,
    ...action,
    strangerMessage: stranger.message,
  })),
);

async function addNote(screen: Screen) {
  await getNewNote(screen).fill(INTERVIEW_NOTE.content);
  await screen.getByRole('button', { name: 'Add note' }).click();
}

function getNewNote(screen: Screen) {
  return screen.getByRole('textbox', { name: 'New note' });
}

function getGlobex(screen: Screen) {
  return screen.getByRole('link', { name: /^Globex/ });
}

function getAcme(screen: Screen) {
  return screen.getByRole('link', { name: /^Acme/ });
}

function getSent({ api, request }: { api: HeldTab['api']; request: string }) {
  return api.getRequests().filter((sent) => sent.request === request);
}

function getListRequests({ api }: Pick<HeldTab, 'api'>) {
  return api
    .getRequests()
    .filter(({ request }) => request.startsWith('GET /api/job-applications?'));
}

it('ends up as the other User when they log in in another tab right after the same one', async () => {
  const { screen, api, checks, logInElsewhere } = await renderWithHeldChecks({
    url: '/?status=interview',
    handlers: [answersOtherUsersList],
  });
  await expect.element(getAcme(screen)).toBeVisible();
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);
  await logInElsewhere(OTHER_USER_TOKEN);
  api.forgetRequests();

  checks.answerCheck(SAME_USER_LOGIN_TOKEN);
  await expectNoToast(screen);
  expect(api.getRequests()).toEqual([]);
  checks.answerCheck(OTHER_USER_TOKEN);

  await expectOnlyToast({ screen, message: OTHER_USER_MESSAGE });
  await expect
    .element(getSignedInAs({ screen, email: OTHER_USER.email }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
  await expect.element(getGlobex(screen)).toBeVisible();
  expect(new Set(api.getRequests().map(({ token }) => token))).toEqual(
    new Set([OTHER_USER_TOKEN]),
  );
});

it('stays as the same User, with a half-written Note, when they log in in another tab right after another one', async () => {
  const { screen, api, checks, logInElsewhere } = await renderWithHeldChecks({
    url: ACME_PATH,
    handlers: acmePageHandlers,
  });
  await getNewNote(screen).fill(HALF_WRITTEN_NOTE);
  await logInElsewhere(OTHER_USER_TOKEN);
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);
  api.forgetRequests();

  checks.answerCheck(SAME_USER_LOGIN_TOKEN);
  await expectNoToast(screen);
  checks.answerCheck(OTHER_USER_TOKEN);

  await expectNoToast(screen);
  await expect
    .element(getSignedInAs({ screen, email: USER_EMAIL }))
    .toBeVisible();
  await expect.element(getNewNote(screen)).toHaveValue(HALF_WRITTEN_NOTE);
  expect(screen.router.state.location.href).toBe(ACME_PATH);
  expect(api.getRequests()).toEqual([]);
});

it('goes home without a toast when the latest check fails after an earlier one was the same User', async () => {
  const { screen, checks, logInElsewhere } = await renderWithHeldChecks({
    url: '/?status=interview',
    checkAnswers: { [OTHER_USER_TOKEN]: answerServerError },
  });
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);
  await logInElsewhere(OTHER_USER_TOKEN);

  checks.answerCheck(SAME_USER_LOGIN_TOKEN);
  await expectNoToast(screen);
  expect(screen.router.state.location.href).toBe('/?status=interview');
  checks.answerCheck(OTHER_USER_TOKEN);

  await expect.poll(() => screen.router.state.location.href).toBe('/');
  await expectNoToast(screen);
  expect(getSignedInAs({ screen, email: USER_EMAIL }).all()).toHaveLength(0);
});

it('waits to load another view of the list until the same User is confirmed, then asks once with the latest token', async () => {
  const { screen, otherTab, api, checks, logInElsewhere } =
    await renderWithHeldChecks();
  await expect.element(getAcme(screen)).toBeVisible();
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);
  api.forgetRequests();

  await screen.router.navigate({ to: '/', search: { sort: 'company' } });
  // A refresh in the other tab is not another login.
  await otherTab.shareRefreshedToken(REFRESHED_TOKEN);
  await settleRequests();
  expect(api.getRequests()).toEqual([]);
  checks.answerCheck(SAME_USER_LOGIN_TOKEN);

  await expect.poll(() => getListRequests({ api })).toHaveLength(1);
  await expectNoToast(screen);
  expect(api.getRequests()).toEqual([
    {
      request: expect.stringContaining('sort=company'),
      token: REFRESHED_TOKEN,
    },
  ]);
  expect(screen.router.state.location.href).toBe('/?sort=company');
});

it("never loads a view asked for before another User's login was confirmed", async () => {
  const { screen, api, checks, logInElsewhere } = await renderWithHeldChecks({
    handlers: [answersOtherUsersList],
  });
  await expect.element(getAcme(screen)).toBeVisible();
  await logInElsewhere(OTHER_USER_TOKEN);
  api.forgetRequests();

  await screen.router.navigate({ to: '/', search: { sort: 'company' } });
  await settleRequests();
  checks.answerCheck(OTHER_USER_TOKEN);

  await expectOnlyToast({ screen, message: OTHER_USER_MESSAGE });
  await expect.element(getGlobex(screen)).toBeVisible();
  const listRequests = getListRequests({ api });
  expect(listRequests.length).toBeGreaterThan(0);
  expect(
    listRequests.filter(({ request }) => request.includes('sort=company')),
  ).toEqual([]);
});

it.for(actionsOnAcme)(
  'sends a $action made while the tab asks who logged in once it was the same User',
  async ({ act, request, message }) => {
    const { screen, api, checks, logInElsewhere } = await renderWithHeldChecks({
      url: ACME_PATH,
      handlers: acmePageHandlers,
    });
    await logInElsewhere(SAME_USER_LOGIN_TOKEN);

    await act(screen);
    await settleRequests();
    expect(getSent({ api, request })).toEqual([]);
    checks.answerCheck(SAME_USER_LOGIN_TOKEN);

    await expectOnlyToast({ screen, message });
    expect(getSent({ api, request })).toEqual([
      { request, token: SAME_USER_LOGIN_TOKEN },
    ]);
  },
);

it.for(strangersDuringActions)(
  'never sends a $action, and says nothing of it, when $stranger',
  async ({ act, request, token, checkAnswers, strangerMessage }) => {
    const { screen, api, checks, logInElsewhere } = await renderWithHeldChecks({
      url: ACME_PATH,
      checkAnswers,
      handlers: acmePageHandlers,
    });
    await logInElsewhere(token);
    await act(screen);
    await settleRequests();

    checks.answerCheck(token);

    await expect.poll(() => screen.router.state.location.href).toBe('/');
    await expectToast({ screen, message: strangerMessage });
    expect(getSent({ api, request })).toEqual([]);
  },
);

it('closes a form it was saving, on home, and shows home when the check failed', async () => {
  let isServerDown = true;
  const { screen, api, checks, logInElsewhere } = await renderWithHeldChecks({
    checkAnswers: {
      // Home asks again who is logged in, and is told.
      [SAME_USER_LOGIN_TOKEN]: () => {
        const answer = isServerDown
          ? answerServerError()
          : answerUser(CURRENT_USER);
        isServerDown = false;
        return answer;
      },
    },
  });
  await expect.element(getAcme(screen)).toBeVisible();
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);
  await screen.getByRole('button', { name: 'New job application' }).click();
  const modal = screen.getByRole('dialog', { name: 'New job application' });
  await modal.getByRole('textbox', { name: 'Company' }).fill('Initech');
  await modal.getByRole('textbox', { name: 'Position' }).fill('Developer');
  await modal.getByRole('button', { name: 'Add job application' }).click();
  await settleRequests();
  api.forgetRequests();

  checks.answerCheck(SAME_USER_LOGIN_TOKEN);
  await expect.poll(() => modal.all()).toHaveLength(0);
  await expect.element(getAcme(screen)).toBeVisible();
  await expectNoToast(screen);
  expect(
    api.getRequests().filter(({ request }) => request.startsWith('POST')),
  ).toEqual([]);
});

it('shows the spinner, not the last User, while home asks again who logged in after a failed check', async () => {
  const homeCheck = holdsAnswer();
  let requestCount = 0;
  const { screen, otherTab } = await renderWithHeldChecks({
    handlers: [
      http.get('/api/users/me', async ({ request, response }) => {
        if (
          request.headers.get('Authorization') !== `Bearer ${REFRESHED_TOKEN}`
        ) {
          return undefined;
        }
        requestCount += 1;
        if (requestCount === 1) {
          return response.untyped(answerServerError());
        }
        await homeCheck.answerAllowed;
        return response(200).json(OTHER_USER);
      }),
    ],
  });
  await expect.element(getAcme(screen)).toBeVisible();

  await otherTab.shareLogin(REFRESHED_TOKEN);

  await expect
    .element(screen.getByRole('status', { name: 'Checking your session' }))
    .toBeVisible();
  await expect.element(getAcme(screen)).not.toBeInTheDocument();
  homeCheck.allowAnswer();
  await expect
    .element(getSignedInAs({ screen, email: OTHER_USER.email }))
    .toBeVisible();
  await expect.element(getAcme(screen)).toBeVisible();
  await expectNoToast(screen);
});

it('waits to try a refused request again until it knows who logged in in another tab', async () => {
  const refusal = holdsAnswer();
  const { screen, api, checks, logInElsewhere } = await renderWithHeldChecks({
    handlers: [
      http.get('/api/job-applications', async ({ request, response }) => {
        if (request.headers.get('Authorization') !== `Bearer ${ACCESS_TOKEN}`) {
          return undefined;
        }
        await refusal.answerAllowed;
        return response.untyped(answerAccessTokenRefusal());
      }),
    ],
  });
  await expect.poll(() => getListRequests({ api })).toHaveLength(1);
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);
  api.forgetRequests();

  refusal.allowAnswer();
  await settleRequests();
  expect(api.getRequests()).toEqual([]);
  checks.answerCheck(SAME_USER_LOGIN_TOKEN);

  await expect.element(getAcme(screen)).toBeVisible();
  expect(api.getRequests()).toEqual([
    {
      request: expect.stringContaining('/api/job-applications?'),
      token: SAME_USER_LOGIN_TOKEN,
    },
  ]);
});

it('never tries a refused delete again as another User who logged in in another tab', async () => {
  const acmeDelete = holdsAcmeDelete(answerAccessTokenRefusal);
  const { screen, api, checks, logInElsewhere } = await renderWithHeldChecks({
    url: ACME_PATH,
    handlers: [acmeDelete.handler, answersAcme, answersNotes([])],
  });
  await deleteJobApplication(screen);
  await expect.poll(acmeDelete.getRequestCount).toBe(1);
  await logInElsewhere(OTHER_USER_TOKEN);
  acmeDelete.answerDelete();
  await settleRequests();

  checks.answerCheck(OTHER_USER_TOKEN);

  await expectOnlyToast({ screen, message: OTHER_USER_MESSAGE });
  expect(acmeDelete.getRequestCount()).toBe(1);
  expect(
    api.getRequests().filter(({ request }) => request.startsWith('POST')),
  ).toHaveLength(1);
});

it.for([
  {
    outcome: 'says nothing of a delete',
    lastUser: 'another User',
    tokens: [SAME_USER_LOGIN_TOKEN, OTHER_USER_TOKEN],
    message: OTHER_USER_MESSAGE,
  },
  {
    outcome: 'says a delete was done',
    lastUser: 'the same User',
    tokens: [OTHER_USER_TOKEN, SAME_USER_LOGIN_TOKEN],
    message: DELETED_MESSAGE,
  },
])(
  '$outcome answered between two logins and their checks when the last was $lastUser',
  async ({ tokens: [firstToken = '', lastToken = ''], message }) => {
    const acmeDelete = holdsAcmeDelete();
    const { screen, checks, logInElsewhere } = await renderWithHeldChecks({
      url: ACME_PATH,
      handlers: [acmeDelete.handler, answersAcme, answersNotes([])],
    });
    await deleteJobApplication(screen);
    await expect
      .element(screen.getByRole('heading', LIST_HEADING))
      .toBeVisible();
    await logInElsewhere(firstToken);
    await logInElsewhere(lastToken);

    acmeDelete.answerDelete();
    await expectNoToast(screen);
    checks.answerCheck(firstToken);
    await expectNoToast(screen);
    checks.answerCheck(lastToken);

    await expectOnlyToast({ screen, message });
  },
);

it("does nothing about a 401 on an earlier login's check", async () => {
  const { screen, api, checks, logInElsewhere } = await renderWithHeldChecks({
    checkAnswers: { [OTHER_USER_TOKEN]: answerAccessTokenRefusal },
  });
  await expect.element(getAcme(screen)).toBeVisible();
  await logInElsewhere(OTHER_USER_TOKEN);
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);
  api.forgetRequests();

  checks.answerCheck(OTHER_USER_TOKEN);
  await expectNoToast(screen);
  checks.answerCheck(SAME_USER_LOGIN_TOKEN);

  await expectNoToast(screen);
  await expect
    .element(getSignedInAs({ screen, email: USER_EMAIL }))
    .toBeVisible();
  expect(api.getRequests()).toEqual([]);
});
