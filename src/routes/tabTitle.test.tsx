import { beforeEach, expect, it } from 'vitest';

import type { components } from '@/shared/api/schema.d.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_PATH,
  answersAcme,
  answersJobApplications,
  GLOBEX,
  GLOBEX_PATH,
  pageOf,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import {
  acceptsLogin,
  acceptsLogout,
  answerAccessTokenRefusal,
  answerProblem,
  answersCurrentUser,
  answersRefresh,
  CURRENT_USER,
  logInThroughForm,
  refusesLaterRefreshes,
  refusesRefresh,
} from '@/test/logIn.ts';
import { answersNotes } from '@/test/notes.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { switchBackToTab } from '@/test/tabFocus.ts';
import { showHeaderControls } from '@/test/viewport.ts';

type JobApplication = components['schemas']['JobApplicationResponse'];
type Screen = Awaited<ReturnType<typeof renderRoute>>;
type Handlers = Parameters<typeof renderRoute>[0]['handlers'];

const ACME_TITLE = 'Backend Developer at Acme · JobTracker';
const LOGIN_TITLE = 'Log in · JobTracker';
const LIST_TITLE = 'Job applications · JobTracker';

const answersList = answersJobApplications(
  pageOf({ content: [ACME], totalElements: 13, number: 1 }),
);
const answersNoNotes = answersNotes([]);

const loggedOutPages = [
  { page: 'login', url: '/login', title: LOGIN_TITLE },
  {
    page: 'register',
    url: '/register',
    title: 'Create an account · JobTracker',
  },
];

const loggedInPages = [
  {
    page: 'the list, whatever its filters and page',
    url: '/?status=interview&page=2',
    title: LIST_TITLE,
  },
  { page: 'a Job Application', url: ACME_PATH, title: ACME_TITLE },
];

const sessionEnds = [
  {
    end: 'the User logs out',
    endSession: async (screen: Screen) => {
      await screen.getByRole('button', { name: 'Log out' }).click();
    },
  },
  {
    end: 'the session expires',
    endSession: async () => {
      switchBackToTab();
    },
  },
];

beforeEach(async () => {
  // Tests don't load index.html, which sets this title.
  document.title = 'JobTracker';
  await showHeaderControls();
});

function renderLoggedIn({
  url,
  handlers = [],
}: {
  url: string;
  handlers?: Handlers;
}) {
  return renderRoute({
    url,
    handlers: [
      ...handlers,
      answersRefresh,
      answersCurrentUser,
      answersAcme,
      answersList,
      answersNoNotes,
    ],
  });
}

async function expectTitle(title: string) {
  await expect.poll(() => document.title).toBe(title);
}

async function expectHeading({
  screen,
  name,
}: {
  screen: Screen;
  name: string;
}) {
  await expect
    .element(screen.getByRole('heading', { level: 1, name }))
    .toBeVisible();
}

it.for(loggedOutPages)('names $page in the tab', async ({ url, title }) => {
  await renderRoute({ url, handlers: [refusesRefresh] });

  await expectTitle(title);
});

it.for(loggedInPages)('names $page in the tab', async ({ url, title }) => {
  await renderLoggedIn({ url });

  await expectTitle(title);
});

it("keeps the login page's title until the list has replaced it", async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let hasRequestArrived = false;
  const screen = await renderRoute({
    url: '/login',
    handlers: [
      refusesRefresh,
      acceptsLogin,
      http.get('/api/users/me', async ({ response }) => {
        hasRequestArrived = true;
        await answerAllowed;
        return response(200).json(CURRENT_USER);
      }),
      answersList,
    ],
  });
  await logInThroughForm({ screen });
  await expect.poll(() => hasRequestArrived).toBe(true);

  expect(document.title).toBe(LOGIN_TITLE);

  allowAnswer();

  await expectHeading({ screen, name: 'Job applications' });
  await expectTitle(LIST_TITLE);
});

it("names only the app while another Job Application loads, and when it can't be loaded", async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderLoggedIn({
    url: ACME_PATH,
    handlers: [
      http.get('/api/job-applications/{id}', async ({ params, response }) => {
        if (params.id !== GLOBEX.id) {
          return undefined;
        }
        await answerAllowed;
        return response.untyped(answerProblem(SERVER_ERROR));
      }),
    ],
  });
  await expectTitle(ACME_TITLE);

  void screen.router.navigate({ href: GLOBEX_PATH });
  await expect
    .element(
      screen.getByRole('status', { name: 'Loading the job application' }),
    )
    .toBeVisible();

  expect(document.title).toBe('JobTracker');

  allowAnswer();

  await expect
    .element(
      screen.getByText("Couldn't load this job application.", { exact: true }),
    )
    .toBeVisible();
  expect(document.title).toBe('JobTracker');
});

it('names only the app during the start-up check', async () => {
  const { answerAllowed } = holdsAnswer();
  const screen = await renderRoute({
    url: ACME_PATH,
    handlers: [
      http.post('/api/auth/web/refresh', async () => {
        await answerAllowed;
        return undefined;
      }),
      refusesRefresh,
    ],
  });

  await expect
    .element(screen.getByRole('status', { name: 'Checking your session' }))
    .toBeVisible();
  expect(document.title).toBe('JobTracker');
});

it('names only the app on the error screen', async () => {
  const screen = await renderRoute({
    url: '/login',
    handlers: [
      refusesRefresh,
      acceptsLogin,
      http.get('/api/users/me', ({ response }) =>
        response.untyped(answerProblem(SERVER_ERROR)),
      ),
    ],
  });
  await expectTitle(LOGIN_TITLE);

  await logInThroughForm({ screen });

  await expectHeading({ screen, name: 'Something went wrong' });
  expect(document.title).toBe('JobTracker');
});

it('names only the app on the style guide', async () => {
  const screen = await renderRoute({
    url: '/login',
    handlers: [refusesRefresh],
  });
  await expectTitle(LOGIN_TITLE);

  await screen.router.navigate({ to: '/style-guide' });

  await expectHeading({ screen, name: 'Style guide' });
  expect(document.title).toBe('JobTracker');
});

it('changes with an edit of the company and the position, once it is saved', async () => {
  let saved: JobApplication = ACME;
  const screen = await renderLoggedIn({
    url: ACME_PATH,
    handlers: [
      http.get('/api/job-applications/{id}', ({ response }) =>
        response(200).json(saved),
      ),
      http.put('/api/job-applications/{id}', async ({ request, response }) => {
        saved = { ...saved, ...(await request.clone().json()) };
        return response(200).json(saved);
      }),
    ],
  });
  await screen.getByRole('button', { name: 'Edit', exact: true }).click();
  const modal = screen.getByRole('dialog', { name: 'Edit job application' });
  await expect.element(modal).toBeVisible();

  await modal.getByRole('textbox', { name: 'Company' }).fill('Globex');
  await modal.getByRole('textbox', { name: 'Position' }).fill('Team Lead');

  expect(document.title).toBe(ACME_TITLE);

  await modal.getByRole('button', { name: 'Save changes' }).click();

  await expectTitle('Team Lead at Globex · JobTracker');
});

it.for(sessionEnds)(
  'takes the company out of the tab when $end',
  async ({ endSession }) => {
    let isTokenRefused = false;
    const screen = await renderLoggedIn({
      url: ACME_PATH,
      handlers: [
        refusesLaterRefreshes(),
        acceptsLogout,
        http.get('/api/job-applications/{id}', ({ response }) =>
          isTokenRefused
            ? response.untyped(answerAccessTokenRefusal())
            : undefined,
        ),
      ],
    });
    await expectTitle(ACME_TITLE);

    // Only the expiry case asks the API again.
    isTokenRefused = true;
    await endSession(screen);

    await expectHeading({ screen, name: 'Log in' });
    expect(document.title).toBe(LOGIN_TITLE);
  },
);
