import { beforeEach, expect, it } from 'vitest';

import {
  answerDeleted,
  answerServerError,
  DELETE_FAILED_MESSAGE,
  DELETED_MESSAGE,
  deleteJobApplication,
  holdsAcmeDelete,
} from '@/test/deleteAcme.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_PATH,
  answersAcme,
  answersJobApplications,
  GLOBEX,
  LIST_HEADING,
  pageOf,
} from '@/test/jobApplications.ts';
import {
  acceptsLogout,
  ACCESS_TOKEN_REFUSAL,
  accessTokenRefusalHeaders,
  answerProblem,
  answersCurrentUser,
  answersRefresh,
  CURRENT_USER,
  REFRESH_REFUSAL,
} from '@/test/logIn.ts';
import { answersNotes } from '@/test/notes.ts';
import { openOtherTab } from '@/test/otherTab.ts';
import {
  answersEachUser,
  OTHER_USER,
  OTHER_USER_TOKEN,
  SAME_USER_LOGIN_TOKEN,
} from '@/test/otherUser.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { expectNoToast, expectOnlyToast, getToasts } from '@/test/toasts.ts';
import { showHeaderControls } from '@/test/viewport.ts';

beforeEach(showHeaderControls);

type RenderRouteOptions = Parameters<typeof renderRoute>[0];
type Screen = Awaited<ReturnType<typeof renderRoute>>;

// Twice the time a dismissed toast takes to go.
const TOAST_LEAVING_MS = 400;

const LOGGED_OUT_MESSAGE = 'You were logged out in another tab.';

const deleteAnswers = [
  {
    answered: 'succeeds',
    answer: answerDeleted,
  },
  { answered: 'fails', answer: answerServerError },
];

async function confirmAcmeDelete(
  handlers: NonNullable<RenderRouteOptions['handlers']>,
) {
  const screen = await renderRoute({
    url: ACME_PATH,
    handlers: [
      ...handlers,
      answersRefresh,
      answersEachUser,
      answersCurrentUser,
      answersAcme,
      answersJobApplications(pageOf({ content: [ACME, GLOBEX] })),
      answersNotes([]),
    ],
  });
  await deleteJobApplication(screen);
  return screen;
}

// Confirmed, and on the list.
async function renderAcmeBeingDeleted(
  handlers: NonNullable<RenderRouteOptions['handlers']>,
) {
  const screen = await confirmAcmeDelete(handlers);
  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  return screen;
}

// Answers the check of who logged in only once allowed.
function holdsUserCheck({ answer }: { answer: () => Response }) {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let requestCount = 0;
  const handler = http.get('/api/users/me', async ({ request, response }) => {
    if (
      request.headers.get('Authorization') !== `Bearer ${SAME_USER_LOGIN_TOKEN}`
    ) {
      return undefined;
    }
    requestCount += 1;
    await answerAllowed;
    return response.untyped(answer());
  });
  return {
    handler,
    allowAnswer,
    getRequestCount: () => requestCount,
  };
}

async function answerDeleteDuringUserCheck(answer: () => Response) {
  const otherTab = openOtherTab();
  const acmeDelete = holdsAcmeDelete();
  const userCheck = holdsUserCheck({ answer });
  const screen = await renderAcmeBeingDeleted([
    acmeDelete.handler,
    userCheck.handler,
  ]);
  await otherTab.shareLogin(SAME_USER_LOGIN_TOKEN);
  await expect.poll(userCheck.getRequestCount).toBe(1);
  acmeDelete.answerDelete();
  await expectNoToast(screen);
  userCheck.allowAnswer();
  return screen;
}

function getLoginHeading(screen: Screen) {
  return screen.getByRole('heading', { level: 1, name: 'Log in' });
}

it.for(deleteAnswers)(
  'shows no toast on the login page when a delete $answered after "Log out"',
  async ({ answer }) => {
    const { handler, answerDelete } = holdsAcmeDelete(answer);
    const screen = await renderAcmeBeingDeleted([handler, acceptsLogout]);
    await screen.getByRole('button', { name: 'Log out' }).click();
    await expect.element(getLoginHeading(screen)).toBeVisible();

    answerDelete();

    await expectNoToast(screen);
  },
);

it("says only that the session expired when it does on the delete's own request", async () => {
  let isExpired = false;
  const screen = await confirmAcmeDelete([
    http.delete('/api/job-applications/{id}', ({ response }) => {
      isExpired = true;
      return response(401).json(ACCESS_TOKEN_REFUSAL, {
        headers: accessTokenRefusalHeaders,
      });
    }),
    http.post('/api/auth/web/refresh', ({ response }) =>
      isExpired ? response.untyped(answerProblem(REFRESH_REFUSAL)) : undefined,
    ),
  ]);

  await expect.element(getLoginHeading(screen)).toBeVisible();
  await expectOnlyToast({
    screen,
    message: 'Your session expired. Log in again.',
  });
});

it('says only that the User was logged out when that happens in another tab before the answer', async () => {
  const otherTab = openOtherTab();
  const { handler, answerDelete } = holdsAcmeDelete();
  const screen = await renderAcmeBeingDeleted([handler]);
  await otherTab.logOut();
  await expect.element(getLoginHeading(screen)).toBeVisible();

  answerDelete();

  await expectOnlyToast({ screen, message: LOGGED_OUT_MESSAGE });
});

it('still says it was deleted when the same User logged in in another tab before the answer', async () => {
  const otherTab = openOtherTab();
  const { handler, answerDelete } = holdsAcmeDelete();
  const userCheck = holdsUserCheck({
    answer: () => Response.json(CURRENT_USER),
  });
  userCheck.allowAnswer();
  const screen = await renderAcmeBeingDeleted([handler, userCheck.handler]);
  await otherTab.shareLogin(SAME_USER_LOGIN_TOKEN);
  await expect.poll(userCheck.getRequestCount).toBe(1);
  await expectNoToast(screen);

  answerDelete();

  await expectOnlyToast({ screen, message: DELETED_MESSAGE });
});

it('waits to say it was deleted until the tab knows the same User logged in in another one', async () => {
  const screen = await answerDeleteDuringUserCheck(() =>
    Response.json(CURRENT_USER),
  );

  await expectOnlyToast({ screen, message: DELETED_MESSAGE });
});

it('says only who logged in when another User did in another tab before the answer', async () => {
  const screen = await answerDeleteDuringUserCheck(() =>
    Response.json(OTHER_USER),
  );

  await expectOnlyToast({
    screen,
    message: `You logged in as ${OTHER_USER.email} in another tab.`,
  });
});

it('shows no toast when the tab cannot tell who logged in in another one', async () => {
  const screen = await answerDeleteDuringUserCheck(answerServerError);

  await expectNoToast(screen);
});

it('shows no toast to another User who logged in in another tab', async () => {
  const otherTab = openOtherTab();
  const { handler, answerDelete } = holdsAcmeDelete();
  const screen = await renderAcmeBeingDeleted([handler]);
  await otherTab.shareLogin(OTHER_USER_TOKEN);
  const message = `You logged in as ${OTHER_USER.email} in another tab.`;
  await expectOnlyToast({ screen, message });

  answerDelete();

  await expectOnlyToast({ screen, message });
});

it('takes a failed delete\'s toast off the screen on "Log out"', async () => {
  const { handler, answerDelete } = holdsAcmeDelete(answerServerError);
  const screen = await renderAcmeBeingDeleted([handler, acceptsLogout]);
  answerDelete();
  await expectOnlyToast({ screen, message: DELETE_FAILED_MESSAGE });

  await screen.getByRole('button', { name: 'Log out' }).click();

  await expect.element(getLoginHeading(screen)).toBeVisible();
  await expect.poll(() => getToasts(screen).all()).toHaveLength(0);
});

it('keeps a toast on screen when "Log out" fails', async () => {
  const { handler, answerDelete } = holdsAcmeDelete(answerServerError);
  const screen = await renderAcmeBeingDeleted([
    handler,
    http.post('/api/auth/web/logout', ({ response }) =>
      response.untyped(answerServerError()),
    ),
  ]);
  answerDelete();
  await expectOnlyToast({ screen, message: DELETE_FAILED_MESSAGE });

  await screen.getByRole('button', { name: 'Log out' }).click();

  await expect
    .element(screen.getByText("Couldn't log out. Try again.", { exact: true }))
    .toBeVisible();
  // One dismissed by mistake would still be animating out.
  await new Promise((resolve) => setTimeout(resolve, TOAST_LEAVING_MS));
  await expect
    .element(screen.getByText(DELETE_FAILED_MESSAGE, { exact: true }))
    .toBeVisible();
});

it('never shows a toast a modal was holding when the User logs out in another tab', async () => {
  const otherTab = openOtherTab();
  const { handler, answerDelete } = holdsAcmeDelete();
  let isAcmeDeleted = false;
  const screen = await renderAcmeBeingDeleted([
    handler,
    http.get('/api/job-applications', ({ response }) =>
      isAcmeDeleted
        ? response(200).json(pageOf({ content: [GLOBEX], totalElements: 7 }))
        : undefined,
    ),
  ]);
  await screen.getByRole('button', { name: 'New job application' }).click();
  await expect
    .element(screen.getByRole('dialog', { name: 'New job application' }))
    .toBeVisible();
  isAcmeDeleted = true;
  answerDelete();
  // The reload after the answer: the toast is held by now.
  await expect
    .element(screen.getByText('7 job applications', { exact: true }))
    .toBeVisible();
  expect(getToasts(screen).all()).toHaveLength(0);

  await otherTab.logOut();

  await expect.element(getLoginHeading(screen)).toBeVisible();
  await expectOnlyToast({ screen, message: LOGGED_OUT_MESSAGE });
});
