import { expect, it } from 'vitest';

import type { components } from '@/shared/api/schema.d.ts';
import { SPINNER_DELAY_MS } from '@/shared/ui/Spinner.tsx';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  answersJobApplications,
  pageOf,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import {
  answersCurrentUser,
  answersRefresh,
  problemHeaders,
} from '@/test/logIn.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { switchBackToTab } from '@/test/tabFocus.ts';

const ACME_PATH = `/job-applications/${ACME.id}`;

const answersAcme = http.get(
  '/api/job-applications/{id}',
  ({ params, response }) =>
    params.id === ACME.id
      ? response(200).json(ACME)
      : response.untyped(Response.error()),
);

const NOT_FOUND_MESSAGE =
  "Couldn't find that job application. It may have been deleted.";

// Also the API's answer for another User's Job Application.
const ACME_NOT_FOUND = {
  title: 'Job application not found',
  status: 404,
  detail: `Job application ${ACME.id} not found`,
} satisfies components['schemas']['JobApplicationNotFoundProblem'];

const answersAcmeNotFound = http.get(
  '/api/job-applications/{id}',
  ({ response }) =>
    response(404).json(ACME_NOT_FOUND, { headers: problemHeaders }),
);

const answersList = answersJobApplications(pageOf({ content: [ACME] }));

async function renderAt({
  url,
  handlers = [],
}: Parameters<typeof renderRoute>[0]) {
  return renderRoute({
    url,
    handlers: [answersRefresh, answersCurrentUser, ...handlers],
  });
}

it('opens a Job Application from its card in the list', async () => {
  const screen = await renderAt({
    url: '/',
    handlers: [answersList, answersAcme],
  });

  await screen.getByRole('link', { name: /^Acme/ }).click();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();
  expect(screen.router.state.location.pathname).toBe(ACME_PATH);
});

it("shows every field of a Job Application opened by its URL, times in the viewer's zone", async () => {
  const screen = await renderAt({ url: ACME_PATH, handlers: [answersAcme] });
  const main = screen.getByRole('main');

  await expect
    .element(main.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();
  await expect
    .element(main.getByText('Backend Developer', { exact: true }))
    .toBeVisible();
  await expect
    .element(main.getByText('Interview', { exact: true }))
    .toBeVisible();
  await expect.element(main).toMatchTextContent('Applied On2 Dec 2026, 14:00');
  await expect.element(main).toMatchTextContent('Salary€55 000');
  await expect.element(main).toMatchTextContent('Created2 Dec 2026, 14:05');
  await expect
    .element(main)
    .toMatchTextContent('Details updated9 Dec 2026, 14:30');
});

it('shows a missing salary as "not set" on the detail page', async () => {
  const screen = await renderAt({
    url: ACME_PATH,
    handlers: [
      http.get('/api/job-applications/{id}', ({ response }) =>
        response(200).json({ ...ACME, salary: null }),
      ),
    ],
  });

  await expect
    .element(screen.getByRole('main'))
    .toMatchTextContent('Salarynot setCreated');
});

it('leads back to the list', async () => {
  const screen = await renderAt({
    url: ACME_PATH,
    handlers: [answersAcme, answersList],
  });

  await screen.getByRole('link', { name: 'Back to the list' }).click();

  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Job applications' }),
    )
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});

it('leads back to the list view the User came from, with its filter, sort and page', async () => {
  const listHref = '/?status=interview,offer&sort=company&page=2';
  const screen = await renderAt({
    url: listHref,
    handlers: [
      answersAcme,
      answersJobApplications(
        pageOf({ content: [ACME], totalElements: 13, number: 1 }),
      ),
    ],
  });
  await screen.getByRole('link', { name: /^Acme/ }).click();
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();

  await screen.getByRole('link', { name: 'Back to the list' }).click();

  await expect
    .element(screen.getByRole('heading', { level: 2, name: 'Acme' }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe(listHref);
});

it('shows the spinner once the Job Application takes about 300 ms to load, then the page', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let hasRequestArrived = false;
  const screen = await renderAt({
    url: ACME_PATH,
    handlers: [
      http.get('/api/job-applications/{id}', async ({ response }) => {
        hasRequestArrived = true;
        await answerAllowed;
        return response(200).json(ACME);
      }),
    ],
  });
  const spinner = screen.getByRole('status', {
    name: 'Loading the job application',
  });
  await expect.poll(() => hasRequestArrived).toBe(true);

  expect(spinner.all()).toHaveLength(0);
  await expect
    .element(spinner, { timeout: 2 * SPINNER_DELAY_MS })
    .toBeVisible();

  allowAnswer();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();
  expect(spinner.all()).toHaveLength(0);
});

it("sends the User to the list with a message when the API doesn't find the Job Application", async () => {
  const screen = await renderAt({
    url: ACME_PATH,
    handlers: [answersAcmeNotFound, answersList],
  });

  await expect
    .element(screen.getByText(NOT_FOUND_MESSAGE, { exact: true }))
    .toBeVisible();
  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Job applications' }),
    )
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});

it("doesn't return to a Job Application the API didn't find when the User goes back", async () => {
  let detailRequestCount = 0;
  const screen = await renderAt({
    url: '/',
    handlers: [
      answersList,
      http.get('/api/job-applications/{id}', ({ response }) => {
        detailRequestCount += 1;
        return response(404).json(ACME_NOT_FOUND, { headers: problemHeaders });
      }),
    ],
  });
  await screen.getByRole('link', { name: /^Acme/ }).click();
  await expect
    .element(screen.getByText(NOT_FOUND_MESSAGE, { exact: true }))
    .toBeVisible();

  const backResolved = new Promise<string>((resolve) => {
    const unsubscribe = screen.router.subscribe('onResolved', (event) => {
      unsubscribe();
      resolve(event.toLocation.href);
    });
  });
  screen.router.history.back();

  expect(await backResolved).toBe('/');
  expect(detailRequestCount).toBe(1);
});

it('sends the User to the list with the same message for a link whose id is mangled, without asking the API', async () => {
  let detailRequestCount = 0;
  const screen = await renderAt({
    url: '/job-applications/not-an-id',
    handlers: [
      answersList,
      http.get('/api/job-applications/{id}', ({ response }) => {
        detailRequestCount += 1;
        return response(200).json(ACME);
      }),
    ],
  });

  await expect
    .element(screen.getByText(NOT_FOUND_MESSAGE, { exact: true }))
    .toBeVisible();
  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Job applications' }),
    )
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
  expect(detailRequestCount).toBe(0);
});

it('says the Job Application could not load, and loads it on "Try again"', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let requestCount = 0;
  const screen = await renderAt({
    url: ACME_PATH,
    handlers: [
      http.get('/api/job-applications/{id}', async ({ response }) => {
        requestCount += 1;
        if (requestCount === 1) {
          return response(500).json(SERVER_ERROR, { headers: problemHeaders });
        }
        await answerAllowed;
        return response(200).json(ACME);
      }),
    ],
  });
  const failure = screen.getByText("Couldn't load this job application.", {
    exact: true,
  });

  await expect.element(failure).toBeVisible();
  await expect
    .element(screen.getByRole('link', { name: 'Back to the list' }))
    .toBeVisible();
  const tryAgain = screen.getByRole('button', { name: 'Try again' });

  await tryAgain.click();

  await expect.element(tryAgain).toHaveAttribute('aria-busy', 'true');
  await expect.element(tryAgain).toBeDisabled();

  allowAnswer();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();
  expect(failure.all()).toHaveLength(0);
});

it("says the server can't be reached when the Job Application request gets no answer", async () => {
  const screen = await renderAt({
    url: ACME_PATH,
    handlers: [
      http.get('/api/job-applications/{id}', ({ response }) =>
        response.untyped(Response.error()),
      ),
    ],
  });

  await expect
    .element(
      screen.getByText("Can't reach the server. Check your connection.", {
        exact: true,
      }),
    )
    .toBeVisible();
  await expect
    .element(screen.getByRole('button', { name: 'Try again' }))
    .toBeVisible();
});

it('sends the User to the list with a message when a Job Application they opened before is gone on their next visit', async () => {
  let isAcmeDeleted = false;
  const screen = await renderAt({
    url: ACME_PATH,
    handlers: [
      answersList,
      http.get('/api/job-applications/{id}', ({ response }) =>
        isAcmeDeleted
          ? response(404).json(ACME_NOT_FOUND, { headers: problemHeaders })
          : response(200).json(ACME),
      ),
    ],
  });
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();
  await screen.getByRole('link', { name: 'Back to the list' }).click();
  isAcmeDeleted = true;

  await screen.getByRole('link', { name: /^Acme/ }).click();

  await expect
    .element(screen.getByText(NOT_FOUND_MESSAGE, { exact: true }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});

it("doesn't return to a mangled link when the User goes back", async () => {
  const screen = await renderAt({ url: '/', handlers: [answersList] });
  await expect
    .element(screen.getByRole('heading', { level: 2, name: 'Acme' }))
    .toBeVisible();
  await screen.router.navigate({ href: '/job-applications/not-an-id' });
  await expect
    .element(screen.getByText(NOT_FOUND_MESSAGE, { exact: true }))
    .toBeVisible();

  const backResolved = new Promise<string>((resolve) => {
    const unsubscribe = screen.router.subscribe('onResolved', (event) => {
      unsubscribe();
      resolve(event.toLocation.href);
    });
  });
  screen.router.history.back();

  expect(await backResolved).toBe('/');
  expect(
    screen.getByText(NOT_FOUND_MESSAGE, { exact: true }).all(),
  ).toHaveLength(1);
});

it('sends the User to the list with a message when they switch back to the tab after the Job Application was deleted elsewhere', async () => {
  let isAcmeDeleted = false;
  const screen = await renderAt({
    url: ACME_PATH,
    handlers: [
      answersList,
      http.get('/api/job-applications/{id}', ({ response }) =>
        isAcmeDeleted
          ? response(404).json(ACME_NOT_FOUND, { headers: problemHeaders })
          : response(200).json(ACME),
      ),
    ],
  });
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();
  isAcmeDeleted = true;

  switchBackToTab();

  await expect
    .element(screen.getByText(NOT_FOUND_MESSAGE, { exact: true }))
    .toBeVisible();
  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Job applications' }),
    )
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});
