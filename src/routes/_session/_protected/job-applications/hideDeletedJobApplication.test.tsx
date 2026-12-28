import { expect, it } from 'vitest';

import {
  DELETED_MESSAGE,
  deleteJobApplication,
  getCompanies,
  holdsAcmeDelete,
} from '@/test/deleteAcme.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_PATH,
  answersAcme,
  GLOBEX,
  pageOf,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import {
  answerProblem,
  answersCurrentUser,
  answersRefresh,
} from '@/test/logIn.ts';
import { answersNotes } from '@/test/notes.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { switchBackToTab } from '@/test/tabFocus.ts';
import { expectOnlyToast } from '@/test/toasts.ts';

type RenderRouteOptions = Parameters<typeof renderRoute>[0];
type Screen = Awaited<ReturnType<typeof renderRoute>>;

// Long enough for an answer to reach the page.
const ANSWER_SETTLE_MS = 400;

const PAGE_SIZE = 12;
const FULL_PAGE = [
  ACME,
  ...Array.from({ length: PAGE_SIZE - 1 }, (_, index) => ({
    ...GLOBEX,
    id: `0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1b${String(index).padStart(2, '0')}`,
  })),
];

function renderList({ url, handlers = [] }: RenderRouteOptions) {
  return renderRoute({
    url,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      ...handlers,
      answersAcme,
      answersNotes([]),
    ],
  });
}

async function openAcmeAndDelete(screen: Screen) {
  await screen.getByRole('link', { name: /^Acme/ }).click();
  await deleteJobApplication(screen);
}

it('stays hidden when the list reloads before the answer, and after a success the list cannot reload', async () => {
  const { handler, answerDelete } = holdsAcmeDelete();
  let listRequestCount = 0;
  let canReload = true;
  const screen = await renderList({
    url: '/',
    handlers: [
      handler,
      http.get('/api/job-applications', ({ response }) => {
        listRequestCount += 1;
        return canReload
          ? response(200).json(pageOf({ content: [ACME, GLOBEX] }))
          : response.untyped(answerProblem(SERVER_ERROR));
      }),
    ],
  });
  await openAcmeAndDelete(screen);
  await expect.poll(() => getCompanies(screen)).toEqual(['Globex']);
  // The first load, and the one on landing on the list.
  await expect.poll(() => listRequestCount).toBe(2);

  switchBackToTab();

  await expect.poll(() => listRequestCount).toBe(3);
  await new Promise((resolve) => setTimeout(resolve, ANSWER_SETTLE_MS));
  expect(getCompanies(screen)).toEqual(['Globex']);

  canReload = false;
  answerDelete();

  await expectOnlyToast({ screen, message: DELETED_MESSAGE });
  expect(listRequestCount).toBe(4);
  expect(getCompanies(screen)).toEqual(['Globex']);
  await expect
    .element(screen.getByText('1 job application', { exact: true }))
    .toBeVisible();
});

it('stays hidden when the first list, asked for before the answer, arrives after it', async () => {
  const { handler, answerDelete } = holdsAcmeDelete();
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let listRequestCount = 0;
  const screen = await renderList({
    url: ACME_PATH,
    handlers: [
      handler,
      http.get('/api/job-applications', async ({ response }) => {
        listRequestCount += 1;
        if (listRequestCount > 1) {
          return response(200).json(pageOf({ content: [GLOBEX] }));
        }
        await answerAllowed;
        return response(200).json(pageOf({ content: [ACME, GLOBEX] }));
      }),
    ],
  });
  await deleteJobApplication(screen);
  await expect.poll(() => listRequestCount).toBe(1);

  answerDelete();
  await expectOnlyToast({ screen, message: DELETED_MESSAGE });
  allowAnswer();

  await expect.poll(() => getCompanies(screen)).toEqual(['Globex']);
  await new Promise((resolve) => setTimeout(resolve, ANSWER_SETTLE_MS));
  expect(getCompanies(screen)).toEqual(['Globex']);
});

it('takes it off the count and the number of pages on a page that holds it', async () => {
  const { handler } = holdsAcmeDelete();
  const screen = await renderList({
    url: '/',
    handlers: [
      handler,
      http.get('/api/job-applications', ({ response }) =>
        response(200).json(pageOf({ content: FULL_PAGE, totalElements: 25 })),
      ),
    ],
  });
  const pages = screen.getByRole('navigation', { name: 'Pages' });
  await expect.element(pages).toMatchTextContent('of 3');

  await openAcmeAndDelete(screen);

  await expect
    .element(screen.getByText('24 job applications', { exact: true }))
    .toBeVisible();
  expect(getCompanies(screen)).toHaveLength(PAGE_SIZE - 1);
  await expect.element(pages).toMatchTextContent('of 2');
});

it("keeps the API's count on a page that doesn't hold it", async () => {
  const { handler } = holdsAcmeDelete();
  const screen = await renderList({
    url: '/?page=3',
    handlers: [
      handler,
      http.get('/api/job-applications', ({ request, response }) => {
        const isLastPage =
          new URL(request.url).searchParams.get('page') === '2';
        return response(200).json(
          isLastPage
            ? pageOf({ content: [ACME], totalElements: 25, number: 2 })
            : pageOf({ content: [GLOBEX], totalElements: 25 }),
        );
      }),
    ],
  });

  await openAcmeAndDelete(screen);

  await expect.poll(() => getCompanies(screen)).toEqual(['Globex']);
  expect(screen.router.state.location.href).toBe('/');
  await expect
    .element(screen.getByText('25 job applications', { exact: true }))
    .toBeVisible();
});

it('shows the empty state once the only one is deleted, also when the list then cannot reload', async () => {
  const { handler, answerDelete } = holdsAcmeDelete();
  let canReload = true;
  const screen = await renderList({
    url: '/',
    handlers: [
      handler,
      http.get('/api/job-applications', ({ response }) =>
        canReload
          ? response(200).json(pageOf({ content: [ACME] }))
          : response.untyped(answerProblem(SERVER_ERROR)),
      ),
    ],
  });
  const emptyState = screen.getByText(
    "You haven't added any job applications yet.",
    { exact: true },
  );
  await openAcmeAndDelete(screen);

  await expect.element(emptyState).toBeVisible();

  canReload = false;
  answerDelete();

  await expectOnlyToast({ screen, message: DELETED_MESSAGE });
  await expect.element(emptyState).toBeVisible();
  expect(screen.getByText('1 job application', { exact: true }).all()).toEqual(
    [],
  );
});

it('says no job application matches when the User goes back to the filter only it matched', async () => {
  const { handler } = holdsAcmeDelete();
  const screen = await renderList({
    url: '/?status=interview',
    handlers: [
      handler,
      http.get('/api/job-applications', ({ request, response }) =>
        response(200).json(
          pageOf({
            content: new URL(request.url).searchParams.has('status')
              ? [ACME]
              : [ACME, GLOBEX],
          }),
        ),
      ),
    ],
  });
  await openAcmeAndDelete(screen);
  await expect.poll(() => getCompanies(screen)).toEqual(['Globex']);

  screen.router.history.back();

  await expect
    .element(
      screen.getByText('None of your job applications match these filters.', {
        exact: true,
      }),
    )
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/?status=interview');
});

it('moves to the last page left when the User goes back to the page only it was on', async () => {
  const { handler } = holdsAcmeDelete();
  const requestedPages: (string | null)[] = [];
  const screen = await renderList({
    url: '/?page=2',
    handlers: [
      handler,
      http.get('/api/job-applications', ({ request, response }) => {
        const page = new URL(request.url).searchParams.get('page');
        requestedPages.push(page);
        return response(200).json(
          page === '1'
            ? pageOf({ content: [ACME], totalElements: 13, number: 1 })
            : pageOf({ content: [GLOBEX], totalElements: 13 }),
        );
      }),
    ],
  });
  await openAcmeAndDelete(screen);
  await expect.poll(() => getCompanies(screen)).toEqual(['Globex']);

  screen.router.history.back();

  // Its page was asked for again, so the User was there.
  await expect
    .poll(() => requestedPages.filter((page) => page === '1'))
    .toHaveLength(2);
  await expect.poll(() => screen.router.state.location.href).toBe('/');
  await expect.poll(() => getCompanies(screen)).toEqual(['Globex']);
});

it('stays off the dimmed cards of the view before while the next one loads', async () => {
  const { handler, answerDelete } = holdsAcmeDelete();
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderList({
    url: '/',
    handlers: [
      handler,
      http.get('/api/job-applications', async ({ request, response }) => {
        if (new URL(request.url).searchParams.get('sort') === 'company,asc') {
          await answerAllowed;
        }
        return response(200).json(pageOf({ content: [ACME, GLOBEX] }));
      }),
    ],
  });
  await openAcmeAndDelete(screen);
  await expect.poll(() => getCompanies(screen)).toEqual(['Globex']);
  await screen.router.navigate({ to: '/', search: { sort: 'company' } });
  const cards = screen.getByRole('list', { name: 'Job applications' });
  await expect.element(cards).toHaveAttribute('aria-busy', 'true');

  answerDelete();

  await expectOnlyToast({ screen, message: DELETED_MESSAGE });
  await expect.element(cards).toHaveAttribute('aria-busy', 'true');
  expect(getCompanies(screen)).toEqual(['Globex']);
  allowAnswer();
});
