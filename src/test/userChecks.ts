import { http as mswHttp } from 'msw';
import { expect } from 'vitest';

import type { components } from '@/shared/api/schema.d.ts';

import { holdsAnswer } from './holdsAnswer.ts';
import { http } from './http.ts';
import { ACME, answersJobApplications, pageOf } from './jobApplications.ts';
import {
  answersCurrentUser,
  answersRefresh,
  CURRENT_USER,
  USER_EMAIL,
} from './logIn.ts';
import { openOtherTab } from './otherTab.ts';
import {
  OTHER_USER,
  OTHER_USER_TOKEN,
  SAME_USER_LOGIN_TOKEN,
} from './otherUser.ts';
import { renderRoute } from './renderRoute.tsx';

type Handlers = NonNullable<Parameters<typeof renderRoute>[0]['handlers']>;
type Screen = Awaited<ReturnType<typeof renderRoute>>;
// Keyed by token. An answer may be async, so a test can hold a repeat request.
type CheckAnswers = Record<string, () => Response | Promise<Response>>;

export const LOGGED_OUT_MESSAGE = 'You were logged out in another tab.';
export const OTHER_USER_MESSAGE = `You logged in as ${OTHER_USER.email} in another tab.`;

// Whose the two logins from another tab are, unless a test answers otherwise.
const CHECK_ANSWERS = {
  [SAME_USER_LOGIN_TOKEN]: () => answerUser(CURRENT_USER),
  [OTHER_USER_TOKEN]: () => answerUser(OTHER_USER),
};

export function answerUser(user: components['schemas']['UserResponse']) {
  return Response.json(user);
}

// Long enough for a request to reach the API.
const REQUEST_SETTLE_MS = 200;

export async function settleRequests() {
  await new Promise((resolve) => setTimeout(resolve, REQUEST_SETTLE_MS));
}

export function getSignedInAs({
  screen,
  email,
}: {
  screen: Screen;
  email: string;
}) {
  return screen.getByRole('banner').getByText(`Signed in as ${email}`);
}

// Plays another tab, holding the answer to who each of its logins is:
// `logInElsewhere(token)`, then `checks.answerCheck(token)`.
export function openTabWithHeldChecks({
  checkAnswers = {},
}: {
  checkAnswers?: CheckAnswers;
} = {}) {
  const otherTab = openOtherTab();
  const api = recordsRequests();
  const checks = holdsUserChecks({ ...CHECK_ANSWERS, ...checkAnswers });

  // Resolves once the check has reached the API.
  async function logInElsewhere(token: string) {
    await otherTab.shareLogin(token);
    await expect.poll(() => checks.getRequestCount(token)).toBe(1);
  }
  return {
    otherTab,
    api,
    checks,
    logInElsewhere,
    handlers: [api.handler, checks.handler],
  };
}

export async function renderWithHeldChecks({
  url = '/',
  handlers = [],
  checkAnswers,
}: {
  url?: string;
  handlers?: Handlers;
  checkAnswers?: CheckAnswers;
} = {}) {
  const heldTab = openTabWithHeldChecks({ checkAnswers });
  const screen = await renderRoute({
    url,
    handlers: [
      ...heldTab.handlers,
      ...handlers,
      answersRefresh,
      answersCurrentUser,
      answersJobApplications(pageOf({ content: [ACME] })),
    ],
  });
  await expect
    .element(getSignedInAs({ screen, email: USER_EMAIL }))
    .toBeVisible();
  return { ...heldTab, screen };
}

type SentRequest = { request: string; token: string | undefined };

// Holds the answers to who the User of each of these tokens is, one by one.
function holdsUserChecks(answers: CheckAnswers) {
  const checks = new Map(
    Object.entries(answers).map(([token, answer]) => [
      `Bearer ${token}`,
      { ...holdsAnswer(), answer, requestCount: 0 },
    ]),
  );
  function getCheck(token: string) {
    const check = checks.get(`Bearer ${token}`);
    if (check === undefined) {
      throw new Error(`No user check is held for ${token}`);
    }
    return check;
  }
  const handler = http.get('/api/users/me', async ({ request, response }) => {
    const check = checks.get(request.headers.get('Authorization') ?? '');
    if (check === undefined) {
      return undefined;
    }
    check.requestCount += 1;
    await check.answerAllowed;
    return response.untyped(await check.answer());
  });
  return {
    handler,
    answerCheck: (token: string) => {
      getCheck(token).allowAnswer();
    },
    getRequestCount: (token: string) => getCheck(token).requestCount,
  };
}

// Every API request, as `GET /api/users/me`, with the access token it carries.
// Put it first: it answers nothing, so the next handler does.
function recordsRequests() {
  let requests: SentRequest[] = [];
  const handler = mswHttp.all('/api/*', ({ request }) => {
    const { pathname, search } = new URL(request.url);
    requests = [
      ...requests,
      {
        request: `${request.method} ${pathname}${search}`,
        token: request.headers.get('Authorization')?.replace('Bearer ', ''),
      },
    ];
    return undefined;
  });
  return {
    handler,
    getRequests: () => requests,
    forgetRequests: () => {
      requests = [];
    },
  };
}
