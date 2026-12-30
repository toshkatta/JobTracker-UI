import { expect, it } from 'vitest';

import { clickAtOnce } from '@/test/clickAtOnce.ts';
import { deleteJobApplication, getCompanies } from '@/test/deleteAcme.ts';
import { waitTwoFrames } from '@/test/frames.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_PATH,
  answersAcme,
  LIST_HEADING,
  pageOf,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import {
  answerProblem,
  answersCurrentUser,
  answersRefresh,
} from '@/test/logIn.ts';
import { getDiscardConfirmation } from '@/test/modals.ts';
import { nextResolvedLocation } from '@/test/navigation.ts';
import { answersNotes, NOTES_PATH, RECRUITER_NOTE } from '@/test/notes.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import {
  forgetUnusedDataSoon,
  waitUntilUnusedDataIsForgotten,
} from '@/test/timerDelays.ts';
import { setViewport } from '@/test/viewport.ts';

type Screen = Awaited<ReturnType<typeof renderRoute>>;
type Handlers = Parameters<typeof renderRoute>[0]['handlers'];

const PAGE_SIZE = 12;

// Acme's card, the sixth, is in view there in the tests' window.
const PLACE = 700;

const answersNoNotes = answersNotes([]);

// Enough cards for the page to scroll far past PLACE.
const FULL_PAGE = pageOf({ content: jobApplications(PAGE_SIZE) });

const PAGE_WITHOUT_ACME = pageOf({
  content: FULL_PAGE.content.filter(({ id }) => id !== ACME.id),
});

function jobApplications(count: number) {
  return Array.from({ length: count }, (_, index) =>
    index === 5
      ? ACME
      : {
          ...ACME,
          id: `0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1b${String(index).padStart(2, '0')}`,
          company: `Company ${index}`,
        },
  );
}

function answersList(getPage: () => ReturnType<typeof pageOf>) {
  return http.get('/api/job-applications', ({ response }) =>
    response(200).json(getPage()),
  );
}

const answersFullPage = answersList(() => FULL_PAGE);

async function renderAt({
  url,
  handlers = [],
  shouldUseBrowserHistory,
}: Parameters<typeof renderRoute>[0]) {
  return renderRoute({
    url,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      ...handlers,
      answersFullPage,
      answersAcme,
      answersNoNotes,
    ],
    shouldUseBrowserHistory,
  });
}

function getAcmeCard(screen: Screen) {
  return screen.getByRole('link', { name: /^Acme/ });
}

function getBackLink(screen: Screen) {
  return screen.getByRole('link', { name: 'Back to the list' });
}

async function openAcmeFrom({
  screen,
  place,
}: {
  screen: Screen;
  place: number;
}) {
  await expect.element(getAcmeCard(screen)).toBeVisible();
  window.scrollTo(0, place);
  // A real click may scroll the card further into view first.
  clickAtOnce(getAcmeCard(screen));
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();
}

async function openAcmeFromPlace({
  url = '/',
  handlers,
  shouldUseBrowserHistory,
}: {
  url?: string;
  handlers?: Handlers;
  shouldUseBrowserHistory?: boolean;
} = {}) {
  const screen = await renderAt({ url, handlers, shouldUseBrowserHistory });
  await openAcmeFrom({ screen, place: PLACE });
  return screen;
}

async function expectAtPlace(place: number) {
  await expect.poll(() => window.scrollY).toBe(place);
}

// Any later scroll would come within the next frames.
async function expectAtTop() {
  await waitTwoFrames();
  expect(window.scrollY).toBe(0);
}

function getPageEnd() {
  return document.documentElement.scrollHeight - window.innerHeight;
}

it('leads back to the place in the list the Job Application was opened from', async () => {
  const listHref = '/?q=acme&sort=company';
  const screen = await openAcmeFromPlace({ url: listHref });
  await expect.element(getBackLink(screen)).toHaveAttribute('href', listHref);

  await getBackLink(screen).click();

  await expect.element(getAcmeCard(screen)).toBeInViewport();
  await expectAtPlace(PLACE);
  expect(screen.router.state.location.href).toBe(listHref);
});

it('leads back to the same place after an edit, with the change on its card', async () => {
  const EDITED_ACME = { ...ACME, position: 'Platform Engineer' };
  let isEdited = false;
  const screen = await openAcmeFromPlace({
    handlers: [
      http.put('/api/job-applications/{id}', ({ response }) => {
        isEdited = true;
        return response(200).json(EDITED_ACME);
      }),
      answersList(() =>
        isEdited
          ? pageOf({
              content: FULL_PAGE.content.map((jobApplication) =>
                jobApplication.id === ACME.id ? EDITED_ACME : jobApplication,
              ),
            })
          : FULL_PAGE,
      ),
    ],
  });
  await screen.getByRole('button', { name: 'Edit', exact: true }).click();
  const modal = screen.getByRole('dialog', { name: 'Edit job application' });
  await modal
    .getByRole('textbox', { name: 'Position' })
    .fill(EDITED_ACME.position);
  await modal.getByRole('button', { name: 'Save changes' }).click();
  await expect.element(modal).not.toBeInTheDocument();

  await getBackLink(screen).click();

  await expect
    .element(getAcmeCard(screen).getByText(EDITED_ACME.position))
    .toBeInViewport();
  await expectAtPlace(PLACE);
});

it('leads back to the same place after adding a Note', async () => {
  const screen = await openAcmeFromPlace({
    handlers: [
      http.post(NOTES_PATH, ({ response }) =>
        response(201).json(RECRUITER_NOTE),
      ),
    ],
  });
  const newNote = screen.getByRole('textbox', { name: 'New note' });
  await newNote.fill(RECRUITER_NOTE.content);
  await screen.getByRole('button', { name: 'Add note' }).click();
  await expect.element(newNote).toHaveValue('');

  await getBackLink(screen).click();

  await expect.element(getAcmeCard(screen)).toBeInViewport();
  await expectAtPlace(PLACE);
});

it('waits for the cards when the list has to load again, then shows the same place', async () => {
  forgetUnusedDataSoon();
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let requestCount = 0;
  const screen = await openAcmeFromPlace({
    handlers: [
      http.get('/api/job-applications', async ({ response }) => {
        requestCount += 1;
        if (requestCount > 1) {
          await answerAllowed;
        }
        return response(200).json(FULL_PAGE);
      }),
    ],
  });
  await waitUntilUnusedDataIsForgotten();
  await getBackLink(screen).click();
  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  await expect.poll(() => requestCount).toBe(2);
  await expectAtTop();
  expect(getAcmeCard(screen).all()).toHaveLength(0);

  allowAnswer();

  await expect.element(getAcmeCard(screen)).toBeInViewport();
  await expectAtPlace(PLACE);
});

it('shows a failed load at the top, then the same place once "Try again" brings the cards', async () => {
  // Short enough for the detail page to scroll.
  await setViewport({ height: 300 });
  forgetUnusedDataSoon();
  let shouldFail = false;
  const screen = await openAcmeFromPlace({
    handlers: [
      http.get('/api/job-applications', ({ response }) =>
        shouldFail
          ? response.untyped(answerProblem(SERVER_ERROR))
          : response(200).json(FULL_PAGE),
      ),
    ],
  });
  await waitUntilUnusedDataIsForgotten();
  shouldFail = true;
  window.scrollTo(0, 40);
  expect(window.scrollY).toBe(40);

  await getBackLink(screen).click();

  const tryAgain = screen.getByRole('button', { name: 'Try again' });
  await expect.element(tryAgain).toBeInTheDocument();
  await expectAtTop();

  shouldFail = false;
  await tryAgain.click();

  await expect.element(getAcmeCard(screen)).toBeInTheDocument();
  await expectAtPlace(PLACE);
});

it('stops at the end of a list that has become shorter', async () => {
  forgetUnusedDataSoon();
  let listPage = FULL_PAGE;
  const screen = await openAcmeFromPlace({
    handlers: [answersList(() => listPage)],
  });
  listPage = pageOf({ content: FULL_PAGE.content.slice(0, 3) });
  await waitUntilUnusedDataIsForgotten();

  await getBackLink(screen).click();

  await expect.poll(() => getCompanies(screen)).toHaveLength(3);
  const end = getPageEnd();
  expect(end).toBeGreaterThan(0);
  expect(end).toBeLessThan(PLACE);
  await expectAtPlace(end);
});

it.each([
  { memory: 'still loaded', shouldForget: false },
  { memory: 'to load again', shouldForget: true },
])(
  'stops at the end of the last page left, $memory, when the page it came from is gone',
  async ({ shouldForget }) => {
    if (shouldForget) {
      forgetUnusedDataSoon();
    }
    const LAST_PAGE_LEFT = pageOf({
      content: jobApplications(PAGE_SIZE).slice(6, 9),
    });
    let hasSecondPage = true;
    const screen = await renderAt({
      url: '/',
      handlers: [
        http.get('/api/job-applications', ({ request, response }) => {
          const isSecondPage =
            new URL(request.url).searchParams.get('page') === '1';
          return response(200).json(
            isSecondPage && hasSecondPage
              ? pageOf({
                  content: FULL_PAGE.content,
                  totalElements: PAGE_SIZE + 3,
                  number: 1,
                })
              : {
                  ...LAST_PAGE_LEFT,
                  page: {
                    ...LAST_PAGE_LEFT.page,
                    totalPages: hasSecondPage ? 2 : 1,
                  },
                },
          );
        }),
      ],
    });
    await screen.getByRole('button', { name: 'Next page' }).click();
    await openAcmeFrom({ screen, place: PLACE });
    hasSecondPage = false;
    if (shouldForget) {
      await waitUntilUnusedDataIsForgotten();
    }

    await getBackLink(screen).click();

    await expect.poll(() => screen.router.state.location.href).toBe('/');
    await expect.poll(() => getCompanies(screen)).toHaveLength(3);
    await waitTwoFrames();
    const end = getPageEnd();
    expect(end).toBeGreaterThan(0);
    await expectAtPlace(end);
  },
);

it('leads to the top of the list when the Job Application was opened by its URL', async () => {
  const screen = await renderAt({ url: ACME_PATH });

  await getBackLink(screen).click();

  await expect.element(getAcmeCard(screen)).toBeInTheDocument();
  await expectAtTop();
});

it('leads to the top of the list from a Job Application just created', async () => {
  const screen = await renderAt({
    url: '/',
    handlers: [
      http.post('/api/job-applications', ({ response }) =>
        response(201).json(ACME),
      ),
    ],
  });
  await expect.element(getAcmeCard(screen)).toBeVisible();
  // Leaves "New job application" in view.
  window.scrollTo(0, 40);
  await screen.getByRole('button', { name: 'New job application' }).click();
  const modal = screen.getByRole('dialog', { name: 'New job application' });
  await modal.getByRole('textbox', { name: 'Company' }).fill(ACME.company);
  await modal.getByRole('textbox', { name: 'Position' }).fill(ACME.position);
  await modal.getByRole('button', { name: 'Add job application' }).click();

  await getBackLink(screen).click();

  await expect.element(getAcmeCard(screen)).toBeInTheDocument();
  await expectAtTop();
});

it('leads to the top of the default list after a delete', async () => {
  let listPage = FULL_PAGE;
  const screen = await openAcmeFromPlace({
    url: '/?sort=company',
    handlers: [
      http.delete('/api/job-applications/{id}', ({ response }) => {
        listPage = PAGE_WITHOUT_ACME;
        return response(204).empty();
      }),
      answersList(() => listPage),
    ],
  });

  await deleteJobApplication(screen);

  await expect
    .poll(() => getCompanies(screen))
    .toHaveLength(PAGE_WITHOUT_ACME.content.length);
  expect(screen.router.state.location.href).toBe('/');
  await expectAtTop();
});

it('asks about unsaved changes first, and still leads back to the same place after "Keep editing"', async () => {
  const screen = await openAcmeFromPlace();
  const newNote = screen.getByRole('textbox', { name: 'New note' });
  await newNote.fill('Half a thought');
  const confirmation = getDiscardConfirmation(screen);

  await getBackLink(screen).click();
  await confirmation.getByRole('button', { name: 'Keep editing' }).click();

  await expect.element(confirmation).not.toBeInTheDocument();
  await expect.element(newNote).toHaveValue('Half a thought');
  expect(screen.router.state.location.pathname).toBe(ACME_PATH);

  await getBackLink(screen).click();
  await confirmation.getByRole('button', { name: 'Discard' }).click();

  await expect.element(getAcmeCard(screen)).toBeInViewport();
  await expectAtPlace(PLACE);
});

it("leaves the browser's back button to return to where the User was last", async () => {
  // The skeleton cards reach that far, so the browser returns before the cards.
  const LATER_PLACE = 200;
  forgetUnusedDataSoon();
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let isGoingBack = false;
  const screen = await openAcmeFromPlace({
    handlers: [
      http.get('/api/job-applications', async ({ response }) => {
        if (isGoingBack) {
          await answerAllowed;
        }
        return response(200).json(FULL_PAGE);
      }),
    ],
    shouldUseBrowserHistory: true,
  });
  await getBackLink(screen).click();
  await expectAtPlace(PLACE);
  await openAcmeFrom({ screen, place: LATER_PLACE });
  await waitUntilUnusedDataIsForgotten();
  isGoingBack = true;

  const backResolved = nextResolvedLocation(screen.router);
  screen.router.history.back();
  await backResolved;
  await expectAtPlace(LATER_PLACE);
  allowAnswer();

  await expect.element(getAcmeCard(screen)).toBeInTheDocument();
  await waitTwoFrames();
  expect(window.scrollY).toBe(LATER_PLACE);
});
