import { expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import type { components } from '@/shared/api/schema.d.ts';
import { holdClosing, waitForViewTransition } from '@/test/animations.ts';
import { clickAtOnce } from '@/test/clickAtOnce.ts';
import { loseConnection } from '@/test/connection.ts';
import { fakeClock } from '@/test/fakeClock.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_PATH,
  answersAcme,
  answersJobApplications,
  pageOf,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import {
  answersCurrentUser,
  answersRefresh,
  problemHeaders,
} from '@/test/logIn.ts';
import { nextResolvedLocation } from '@/test/navigation.ts';
import { answersNotes } from '@/test/notes.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { getSelectPopup } from '@/test/selectList.ts';
import { switchBackToTab } from '@/test/tabFocus.ts';
import { getToasts } from '@/test/toasts.ts';
import { typeSearchAndHold, TYPING_PAUSE_MS } from '@/test/typingPause.ts';
import { setViewport } from '@/test/viewport.ts';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

type JobApplication = components['schemas']['JobApplicationResponse'];

// Midday UTC falls on the same day in every time zone the tests run in.
const GLOBEX = {
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a02',
  company: 'Globex',
  position: 'Platform Engineer',
  status: 'APPLIED',
  salary: null,
  appliedOn: '2026-11-20T12:00:00Z',
  createdAt: '2026-11-20T12:00:00Z',
  updatedAt: '2026-11-20T12:00:00Z',
  hasImportantNote: false,
} satisfies JobApplication;

const INITECH = {
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a03',
  company: 'Initech',
  position: 'Software Engineer',
  status: 'REJECTED',
  salary: 0,
  appliedOn: '2026-10-01T12:00:00Z',
  createdAt: '2026-10-01T12:00:00Z',
  updatedAt: '2026-10-15T12:00:00Z',
  hasImportantNote: false,
} satisfies JobApplication;

function withStatus({
  status,
  index,
}: {
  status: JobApplication['status'];
  index: number;
}): JobApplication {
  return {
    ...ACME,
    id: `0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1b0${index}`,
    company: `Company ${index}`,
    status,
  };
}

// Answers every list request with `page`, and keeps each request's query.
function recordsListRequests(page: ReturnType<typeof pageOf>) {
  const requests: URLSearchParams[] = [];
  const handler = http.get('/api/job-applications', ({ request, response }) => {
    requests.push(new URL(request.url).searchParams);
    return response(200).json(page);
  });
  return { requests, handler };
}

// Finds Acme without a search, and nothing with one.
const answersNoSearchMatches = http.get(
  '/api/job-applications',
  ({ request, response }) =>
    response(200).json(
      pageOf({
        content: new URL(request.url).searchParams.has('q') ? [] : [ACME],
      }),
    ),
);

const PAGED_TOTAL = 30;

// The API page `query` asks for, out of 30, holding one card named for it.
function pageAskedFor(query: URLSearchParams) {
  const number = Number(query.get('page'));
  return {
    number,
    page: pageOf({
      content: [{ ...ACME, company: `Company on page ${number + 1}` }],
      totalElements: PAGED_TOTAL,
      number,
    }),
  };
}

// Answers each page asked for, and keeps each request's query.
function recordsPagedRequests() {
  const requests: URLSearchParams[] = [];
  const handler = http.get('/api/job-applications', ({ request, response }) => {
    const query = new URL(request.url).searchParams;
    requests.push(query);
    return response(200).json(pageAskedFor(query).page);
  });
  return { requests, handler };
}

// A button above the list has the same name and effect, so this waits for both
// and presses the empty state's.
async function pressEmptyStateButton({
  screen,
  name,
}: {
  screen: Screen;
  name: 'Clear search' | 'Clear filters';
}) {
  const buttons = screen.getByRole('button', { name, exact: true });
  await expect.poll(() => buttons.all()).toHaveLength(2);
  await buttons.last().click();
}

function getStatusFilter(screen: Screen) {
  return screen.getByRole('button', { name: 'Status', exact: true });
}

// Long enough for text left in the box to be searched for, or for a late answer
// to reach the page.
const SEARCH_SETTLE_MS = 1000;

function getSearchBox(screen: Screen) {
  return screen.getByRole('textbox', { name: 'Search', exact: true });
}

// Leaves the draft unapplied, so a test can apply, cancel or look first.
async function tickStatuses({
  screen,
  names,
}: {
  screen: Screen;
  names: readonly string[];
}) {
  await getStatusFilter(screen).click();
  const popup = screen.getByRole('dialog', { name: 'Status' });
  for (const name of names) {
    await popup.getByRole('checkbox', { name }).click();
  }
  return popup;
}

async function openStatusListWithArrowDown(screen: Screen) {
  await expect.element(getStatusFilter(screen)).toBeVisible();
  getStatusFilter(screen).element().focus();
  await userEvent.keyboard('{ArrowDown}');
  const popup = screen.getByRole('dialog', { name: 'Status' });
  await expect
    .element(popup.getByRole('checkbox', { name: 'Applied' }))
    .toHaveFocus();
  return popup;
}

async function renderHome(
  handlers: Parameters<typeof renderRoute>[0]['handlers'],
) {
  return renderRoute({
    url: '/',
    handlers: [answersRefresh, answersCurrentUser, ...(handlers ?? [])],
  });
}

it('asks for the first page of 12, newest Applied On first', async () => {
  const requests: URLSearchParams[] = [];
  await renderHome([
    http.get('/api/job-applications', ({ request, response }) => {
      requests.push(new URL(request.url).searchParams);
      return response(200).json(pageOf({ content: [ACME] }));
    }),
  ]);

  await expect.poll(() => requests).toHaveLength(1);
  expect(requests[0]?.get('page')).toBe('0');
  expect(requests[0]?.get('size')).toBe('12');
  expect(requests[0]?.getAll('sort')).toEqual(['appliedOn,desc']);
});

it('opens the view a link holds, asking the API for the Status as its code and the sort as one value', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME], totalElements: 13, number: 1 }),
  );
  const screen = await renderRoute({
    url: '/?status=interview&sort=salary&direction=desc&page=2',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });

  await expect
    .element(screen.getByRole('navigation', { name: 'Pages' }))
    .toHaveTextContent('Page 2 of 2');
  await expect.element(getStatusFilter(screen)).toHaveTextContent('Interview');
  await expect
    .element(screen.getByRole('combobox', { name: 'Sort by' }))
    .toHaveTextContent('Salary');
  await expect
    .element(screen.getByRole('button', { name: 'Sort ascending' }))
    .toBeVisible();
  expect(requests).toHaveLength(1);
  expect(requests[0]?.getAll('status')).toEqual(['INTERVIEW']);
  expect(requests[0]?.getAll('sort')).toEqual(['salary,desc']);
  expect(requests[0]?.get('page')).toBe('1');
  expect(requests[0]?.get('size')).toBe('12');
});

it('shows each Job Application as a card, in the order the API sends them, with the total', async () => {
  // The day after Acme was last updated, so its card shows the date.
  fakeClock({ now: new Date('2026-12-10T12:00:00Z') });
  const screen = await renderHome([
    answersJobApplications(
      pageOf({ content: [ACME, GLOBEX, INITECH], totalElements: 14 }),
    ),
  ]);
  const cards = screen
    .getByRole('list', { name: 'Job applications' })
    .getByRole('listitem');

  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Job applications' }),
    )
    .toBeVisible();
  await expect
    .element(screen.getByText('14 job applications', { exact: true }))
    .toBeVisible();
  await expect.element(cards.first()).toBeVisible();
  expect(
    cards.all().map((card) => card.getByRole('heading').element().textContent),
  ).toEqual(['Acme', 'Globex', 'Initech']);
  const acme = cards.first();
  await expect.element(acme.getByText('Backend Developer')).toBeVisible();
  await expect
    .element(acme.getByText('Interview', { exact: true }))
    .toBeVisible();
  await expect.element(acme).toMatchTextContent('Applied On2 Dec 2026');
  await expect.element(acme).toMatchTextContent('Salary€55 000');
  await expect.element(acme).toMatchTextContent('Last Updated9 Dec 2026');
});

it('names one Job Application in the singular', async () => {
  const screen = await renderHome([
    answersJobApplications(pageOf({ content: [ACME] })),
  ]);

  await expect
    .element(screen.getByText('1 job application', { exact: true }))
    .toBeVisible();
});

it('names each Status on its badge', async () => {
  const statuses = [
    { status: 'APPLIED', name: 'Applied' },
    { status: 'INTERVIEW', name: 'Interview' },
    { status: 'OFFER', name: 'Offer' },
    { status: 'ACCEPTED', name: 'Accepted' },
    { status: 'REJECTED', name: 'Rejected' },
    { status: 'WITHDRAWN', name: 'Withdrawn' },
  ] as const;
  const screen = await renderHome([
    answersJobApplications(
      pageOf({
        content: statuses.map(({ status }, index) =>
          withStatus({ status, index }),
        ),
      }),
    ),
  ]);
  const cards = screen
    .getByRole('list', { name: 'Job applications' })
    .getByRole('listitem');

  await expect.element(cards.first()).toBeVisible();
  for (const [index, { name }] of statuses.entries()) {
    await expect
      .element(cards.nth(index).getByText(name, { exact: true }))
      .toBeVisible();
  }
});

it('shows a salary of 0 as "0", and only a missing salary as "not set"', async () => {
  const screen = await renderHome([
    answersJobApplications(pageOf({ content: [GLOBEX, INITECH] })),
  ]);
  const cards = screen
    .getByRole('list', { name: 'Job applications' })
    .getByRole('listitem');

  await expect
    .element(cards.first())
    .toMatchTextContent('Salarynot setLast Updated');
  await expect.element(cards.nth(1)).toMatchTextContent('Salary€0Last Updated');
});

it('shows skeleton cards while the first page loads', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderHome([
    http.get('/api/job-applications', async ({ response }) => {
      await answerAllowed;
      return response(200).json(pageOf({ content: [ACME] }));
    }),
  ]);
  const list = screen.getByRole('list', { name: 'Job applications' });

  await expect.element(list).toHaveAttribute('aria-busy', 'true');
  expect(list.getByRole('heading').all()).toHaveLength(0);

  allowAnswer();

  await expect
    .element(list.getByRole('heading', { name: 'Acme' }))
    .toBeVisible();
  await expect.element(list).not.toHaveAttribute('aria-busy');
});

it('invites a User with no Job Applications to add one', async () => {
  const screen = await renderHome([
    answersJobApplications(pageOf({ content: [] })),
  ]);

  await expect
    .element(
      screen.getByText("You haven't added any job applications yet.", {
        exact: true,
      }),
    )
    .toBeVisible();
  await expect
    .element(
      screen.getByText(
        'Add each one you apply for to keep track of its status and notes.',
        { exact: true },
      ),
    )
    .toBeVisible();
  await expect
    .element(screen.getByRole('button', { name: 'New job application' }))
    .toBeVisible();
  expect(
    screen.getByRole('list', { name: 'Job applications' }).all(),
  ).toHaveLength(0);
});

it('says the list could not load, and loads it on "Try again"', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let requestCount = 0;
  const screen = await renderHome([
    http.get('/api/job-applications', async ({ response }) => {
      requestCount += 1;
      if (requestCount === 1) {
        return response(500).json(SERVER_ERROR, { headers: problemHeaders });
      }
      await answerAllowed;
      return response(200).json(pageOf({ content: [ACME] }));
    }),
  ]);

  await expect
    .element(
      screen.getByText("Couldn't load your job applications.", { exact: true }),
    )
    .toBeVisible();
  const tryAgain = screen.getByRole('button', { name: 'Try again' });

  await tryAgain.click();

  await expect.element(tryAgain).toHaveAttribute('aria-busy', 'true');
  await expect.element(tryAgain).toBeDisabled();

  allowAnswer();

  await expect
    .element(screen.getByRole('heading', { name: 'Acme' }))
    .toBeVisible();
  expect(
    screen
      .getByText("Couldn't load your job applications.", { exact: true })
      .all(),
  ).toHaveLength(0);
});

it("says the server can't be reached when the list request gets no answer", async () => {
  const screen = await renderHome([
    http.get('/api/job-applications', ({ response }) =>
      response.untyped(Response.error()),
    ),
  ]);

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

it('still says the server can\'t be reached after "Try again" with the connection lost', async () => {
  let requestCount = 0;
  const screen = await renderHome([
    http.get('/api/job-applications', ({ response }) => {
      requestCount += 1;
      return response.untyped(Response.error());
    }),
  ]);
  const tryAgain = screen.getByRole('button', { name: 'Try again' });
  await expect.element(tryAgain).toBeVisible();
  loseConnection();

  await tryAgain.click();

  await expect.poll(() => requestCount).toBe(2);
  await expect.element(tryAgain).toBeEnabled();
  await expect
    .element(
      screen.getByText("Can't reach the server. Check your connection.", {
        exact: true,
      }),
    )
    .toBeVisible();
});

it('filters by one Status from page 1, and asks the API for its code', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME], totalElements: 30 }),
  );
  const screen = await renderRoute({
    url: '/?page=2',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  await expect.poll(() => requests).toHaveLength(1);

  const popup = await tickStatuses({ screen, names: ['Interview'] });
  await popup.getByRole('button', { name: 'Apply' }).click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?status=interview');
  expect(requests[1]?.getAll('status')).toEqual(['INTERVIEW']);
  expect(requests[1]?.get('page')).toBe('0');
  await expect.element(getStatusFilter(screen)).toHaveTextContent('Interview');
});

it('filters by several Statuses on Apply, from page 1, asking the API for each code, as one step back', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME], totalElements: 30 }),
  );
  const screen = await renderRoute({
    url: '/?page=2',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  await expect.poll(() => requests).toHaveLength(1);

  // Ticked out of lifecycle order, the URL still has one form.
  const popup = await tickStatuses({ screen, names: ['Offer', 'Interview'] });
  await popup.getByRole('button', { name: 'Apply' }).click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?status=interview,offer');
  expect(requests[1]?.getAll('status')).toEqual(['INTERVIEW', 'OFFER']);
  expect(requests[1]?.get('page')).toBe('0');
  await expect.element(getStatusFilter(screen)).toHaveTextContent('2 statuses');

  const backResolved = nextResolvedLocation(screen.router);
  screen.router.history.back();

  expect((await backResolved).href).toBe('/?page=2');
});

it.each([
  {
    case: 'two Statuses ticked with Space',
    keys: '{ArrowDown} {ArrowDown} {Enter}',
    href: '/?status=interview,offer',
    codes: ['INTERVIEW', 'OFFER'],
  },
  {
    case: 'the Status it is on when nothing is ticked',
    keys: '{ArrowDown}{Enter}',
    href: '/?status=interview',
    codes: ['INTERVIEW'],
  },
])('applies $case with the arrows and Enter', async ({ keys, href, codes }) => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderHome([handler]);
  await expect.poll(() => requests).toHaveLength(1);
  const popup = await openStatusListWithArrowDown(screen);

  await userEvent.keyboard(keys);

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe(href);
  expect(requests[1]?.getAll('status')).toEqual(codes);
  await expect.element(popup).not.toBeInTheDocument();
  await expect.element(getStatusFilter(screen)).toHaveFocus();
});

it('applies nothing on Enter on Cancel in the Status list', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderHome([handler]);
  await expect.poll(() => requests).toHaveLength(1);
  const popup = await openStatusListWithArrowDown(screen);
  await userEvent.keyboard(' ');
  popup.getByRole('button', { name: 'Cancel' }).element().focus();

  await userEvent.keyboard('{Enter}');

  await expect.element(popup).not.toBeInTheDocument();
  await expect
    .element(getStatusFilter(screen))
    .toHaveTextContent('All statuses');
  expect(screen.router.state.location.href).toBe('/');
  expect(requests).toHaveLength(1);
});

it('changes neither the URL nor the request while Statuses are only ticked', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderHome([handler]);
  await expect.poll(() => requests).toHaveLength(1);

  await tickStatuses({ screen, names: ['Interview', 'Offer'] });

  await expect
    .element(getStatusFilter(screen))
    .toHaveTextContent('All statuses');
  expect(screen.router.state.location.href).toBe('/');
  expect(requests).toHaveLength(1);
});

it('opens a link with several Statuses: the count on the filter, a pill each in lifecycle order, and each code in the request', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderRoute({
    url: '/?status=withdrawn,interview',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  const appliedFilters = screen.getByRole('region', {
    name: 'Applied filters',
  });

  await expect
    .element(appliedFilters.getByRole('listitem').first())
    .toHaveTextContent('Status:InterviewWithdrawn');
  await expect.element(getStatusFilter(screen)).toHaveTextContent('2 statuses');
  expect(screen.router.state.location.href).toBe(
    '/?status=interview,withdrawn',
  );
  await expect.poll(() => requests).toHaveLength(1);
  expect(requests[0]?.getAll('status')).toEqual(['INTERVIEW', 'WITHDRAWN']);
});

it('drops an unknown Status from a link silently, keeping the others', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderRoute({
    url: '/?status=interview,pending,offer',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });

  await expect.element(getStatusFilter(screen)).toHaveTextContent('2 statuses');
  expect(screen.router.state.location.href).toBe('/?status=interview,offer');
  await expect.poll(() => requests).toHaveLength(1);
  expect(requests[0]?.getAll('status')).toEqual(['INTERVIEW', 'OFFER']);
  expect(getToasts(screen).all()).toHaveLength(0);
});

it("removes only its own Status with a pill's ✕, from page 1", async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME], totalElements: 30 }),
  );
  const screen = await renderRoute({
    url: '/?status=interview,offer,rejected&page=2',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  const appliedFilters = screen.getByRole('region', {
    name: 'Applied filters',
  });

  await appliedFilters.getByRole('button', { name: 'Remove Offer' }).click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?status=interview,rejected');
  expect(requests[1]?.getAll('status')).toEqual(['INTERVIEW', 'REJECTED']);
  expect(requests[1]?.get('page')).toBe('0');
  await expect
    .element(appliedFilters.getByRole('listitem').first())
    .toHaveTextContent('Status:InterviewRejected');
});

it("removes the Statuses one pill's ✕ at a time, and moves focus to the Status filter once none is left", async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderRoute({
    url: '/?status=interview,offer',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  const appliedFilters = screen.getByRole('region', {
    name: 'Applied filters',
  });

  await appliedFilters
    .getByRole('button', { name: 'Remove Interview' })
    .click();
  await expect
    .element(appliedFilters.getByRole('button', { name: 'Remove Offer' }))
    .toHaveFocus();
  await appliedFilters.getByRole('button', { name: 'Remove Offer' }).click();

  await expect.poll(() => requests).toHaveLength(3);
  expect(screen.router.state.location.href).toBe('/');
  expect(requests[2]?.has('status')).toBe(false);
  expect(appliedFilters.all()).toHaveLength(0);
  await expect.element(getStatusFilter(screen)).toHaveFocus();
});

it('lists the applied filters under the controls, and clears them in one action', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderRoute({
    url: '/?status=interview',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  const appliedFilters = screen.getByRole('region', {
    name: 'Applied filters',
  });
  await expect
    .element(appliedFilters.getByRole('listitem').first())
    .toHaveTextContent('Status:Interview');

  await appliedFilters.getByRole('button', { name: 'Clear filters' }).click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/');
  expect(requests[1]?.has('status')).toBe(false);
  expect(appliedFilters.all()).toHaveLength(0);
});

it("removes the Status filter with its pill's ✕, and moves focus to the Status filter", async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderRoute({
    url: '/?status=interview',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  const appliedFilters = screen.getByRole('region', {
    name: 'Applied filters',
  });

  await appliedFilters
    .getByRole('button', { name: 'Remove Interview' })
    .click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/');
  expect(requests[1]?.has('status')).toBe(false);
  expect(appliedFilters.all()).toHaveLength(0);
  await expect.element(getStatusFilter(screen)).toHaveFocus();
});

it('searches on Enter for the text without the spaces around it, from page 1, as one step back', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME], totalElements: 30 }),
  );
  const screen = await renderRoute({
    url: '/?page=2',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  await expect.poll(() => requests).toHaveLength(1);

  await getSearchBox(screen).fill('  acme ');
  await userEvent.keyboard('{Enter}');

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?q=acme');
  expect(requests[1]?.get('q')).toBe('acme');
  expect(requests[1]?.get('page')).toBe('0');
  await expect.element(getSearchBox(screen)).toHaveValue('acme');

  const backResolved = nextResolvedLocation(screen.router);
  screen.router.history.back();

  expect((await backResolved).href).toBe('/?page=2');
});

it('searches on its own once the User stops typing, not for each letter', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME], totalElements: 30 }),
  );
  const screen = await renderRoute({
    url: '/?page=2',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  await expect.poll(() => requests).toHaveLength(1);

  await getSearchBox(screen).click();
  await userEvent.keyboard('acme');

  expect(screen.router.state.location.href).toBe('/?page=2');
  await expect
    .poll(() => screen.router.state.location.href, {
      timeout: 2 * TYPING_PAUSE_MS,
    })
    .toBe('/?q=acme');
  await expect.poll(() => requests).toHaveLength(2);
  expect(requests[1]?.get('q')).toBe('acme');
  expect(requests[1]?.get('page')).toBe('0');
});

it('leaves the box as typed when it searches on its own, a space at the end included', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderHome([handler]);
  await getSearchBox(screen).click();
  await userEvent.keyboard('data ');
  await expect.poll(() => requests.at(-1)?.get('q')).toBe('data');
  await expect.element(getSearchBox(screen)).toHaveValue('data ');
  await waitForViewTransition();

  await userEvent.keyboard('engineer');

  await expect.poll(() => requests.at(-1)?.get('q')).toBe('data engineer');
  await expect.element(getSearchBox(screen)).toHaveValue('data engineer');
});

it('takes back all the pauses in typing one search as one step', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderRoute({
    url: '/?status=interview',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  await getSearchBox(screen).click();
  await userEvent.keyboard('goo');
  await expect.poll(() => requests.at(-1)?.get('q')).toBe('goo');
  await waitForViewTransition();
  await userEvent.keyboard('gle');
  await expect.poll(() => requests.at(-1)?.get('q')).toBe('google');

  const backResolved = nextResolvedLocation(screen.router);
  screen.router.history.back();

  expect((await backResolved).href).toBe('/?status=interview');
  await expect.element(getSearchBox(screen)).toHaveValue('');
});

it('starts a new step back for a search typed after leaving the box', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderHome([handler]);
  await getSearchBox(screen).fill('acme');
  await expect.poll(() => requests.at(-1)?.get('q')).toBe('acme');
  await waitForViewTransition();
  await userEvent.tab();
  await getSearchBox(screen).fill('globex');
  await expect.poll(() => requests.at(-1)?.get('q')).toBe('globex');

  const backResolved = nextResolvedLocation(screen.router);
  screen.router.history.back();

  expect((await backResolved).href).toBe('/?q=acme');
  await expect.element(getSearchBox(screen)).toHaveValue('acme');
});

it('starts a new step back though the User left the box before its text was searched for', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderHome([handler]);
  await getSearchBox(screen).fill('acme');
  await userEvent.tab();
  await expect.poll(() => requests.at(-1)?.get('q')).toBe('acme');
  await waitForViewTransition();
  await getSearchBox(screen).fill('globex');
  await expect.poll(() => requests.at(-1)?.get('q')).toBe('globex');

  const backResolved = nextResolvedLocation(screen.router);
  screen.router.history.back();

  expect((await backResolved).href).toBe('/?q=acme');
});

it.each([
  {
    action: 'Enter',
    act: () => userEvent.keyboard('{Enter}'),
    typed: ' corp',
    searchText: 'acme corp',
    previousHref: '/?q=acme',
  },
  {
    action: 'the ✕',
    act: async (screen: Screen) => {
      clickAtOnce(screen.getByRole('button', { name: 'Clear search' }));
      await expect.poll(() => screen.router.state.location.href).toBe('/');
    },
    typed: 'globex',
    searchText: 'globex',
    previousHref: '/',
  },
  {
    action: 'a new sort',
    act: async (screen: Screen) => {
      clickAtOnce(screen.getByRole('button', { name: 'Sort ascending' }));
      await expect
        .poll(() => screen.router.state.location.href)
        .toBe('/?q=acme&direction=asc');
    },
    typed: ' corp',
    searchText: 'acme corp',
    previousHref: '/?q=acme&direction=asc',
  },
])(
  'starts a new step back for a search typed after $action',
  async ({ act, typed, searchText, previousHref }) => {
    const { requests, handler } = recordsListRequests(
      pageOf({ content: [ACME] }),
    );
    const screen = await renderHome([handler]);
    await getSearchBox(screen).click();
    await userEvent.keyboard('acme');
    await expect.poll(() => requests.at(-1)?.get('q')).toBe('acme');
    await waitForViewTransition();

    await act(screen);
    await waitForViewTransition();
    await userEvent.keyboard(typed);
    await expect.poll(() => requests.at(-1)?.get('q')).toBe(searchText);

    const backResolved = nextResolvedLocation(screen.router);
    screen.router.history.back();

    expect((await backResolved).href).toBe(previousHref);
  },
);

it('opens page 1 of the new search when the User chooses a page with text still being typed', async () => {
  const { requests, handler } = recordsPagedRequests();
  const screen = await renderHome([handler]);
  const nextButton = screen.getByRole('button', { name: 'Next page' });
  await expect.element(nextButton).toBeVisible();

  await getSearchBox(screen).fill('acme');
  clickAtOnce(nextButton);

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?q=acme');
  expect(requests[1]?.get('q')).toBe('acme');
  expect(requests[1]?.get('page')).toBe('0');
});

it('takes text still being typed along when the sort changes', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderHome([handler]);
  await expect.poll(() => requests).toHaveLength(1);

  await getSearchBox(screen).fill('acme');
  clickAtOnce(screen.getByRole('button', { name: 'Sort ascending' }));

  await expect
    .poll(() => screen.router.state.location.href)
    .toBe('/?q=acme&direction=asc');
  await expect.poll(() => requests.at(-1)?.get('sort')).toBe('appliedOn,asc');
  const sortedSearches = requests
    .filter((query) => query.get('sort') === 'appliedOn,asc')
    .map((query) => query.get('q'));
  expect(sortedSearches).toEqual(['acme']);
  await expect.element(getSearchBox(screen)).toHaveValue('acme');
});

it('forgets text still being typed when the User opens a Job Application', async () => {
  const screen = await renderHome([
    answersJobApplications(pageOf({ content: [ACME] })),
    answersAcme,
    answersNotes([]),
  ]);
  const card = screen.getByRole('link', { name: /^Acme/ });
  await expect.element(card).toBeVisible();

  await getSearchBox(screen).fill('acme');
  await card.click();
  await new Promise((resolve) => {
    setTimeout(resolve, SEARCH_SETTLE_MS);
  });

  expect(screen.router.state.location.pathname).toBe(ACME_PATH);
});

it('opens a Job Application that is slow to load, though the pause in typing ends meanwhile', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderHome([
    answersJobApplications(pageOf({ content: [ACME] })),
    http.get('/api/job-applications/{id}', async ({ response }) => {
      await answerAllowed;
      return response(200).json(ACME);
    }),
    answersNotes([]),
  ]);
  const card = screen.getByRole('link', { name: /^Acme/ });
  await expect.element(card).toBeVisible();

  await getSearchBox(screen).fill('acme');
  // Late enough that the pause ends before the loading page replaces the list.
  await new Promise((resolve) => {
    setTimeout(resolve, TYPING_PAUSE_MS / 2);
  });
  expect(screen.router.state.location.href).toBe('/');
  clickAtOnce(card);
  await new Promise((resolve) => {
    setTimeout(resolve, SEARCH_SETTLE_MS);
  });
  allowAnswer();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();
  expect(screen.router.state.location.pathname).toBe(ACME_PATH);
});

it.each(['', '   '])(
  'takes the search away on Enter in a box holding %j',
  async (text) => {
    const { requests, handler } = recordsListRequests(
      pageOf({ content: [ACME] }),
    );
    const screen = await renderRoute({
      url: '/?q=acme',
      handlers: [answersRefresh, answersCurrentUser, handler],
    });
    await expect.poll(() => requests).toHaveLength(1);

    await getSearchBox(screen).fill(text);
    await userEvent.keyboard('{Enter}');

    await expect.poll(() => requests).toHaveLength(2);
    expect(screen.router.state.location.href).toBe('/');
    expect(requests[1]?.has('q')).toBe(false);
    await expect.element(getSearchBox(screen)).toHaveValue('');
  },
);

it.each([
  { url: '/?q=acme', text: '  acme ', searchText: 'acme' },
  { url: '/', text: '   ', searchText: '' },
])(
  'takes the spaces out of the box on Enter at $url, though the search stays "$searchText"',
  async ({ url, text, searchText }) => {
    const { handler } = recordsListRequests(pageOf({ content: [ACME] }));
    const screen = await renderRoute({
      url,
      handlers: [answersRefresh, answersCurrentUser, handler],
    });
    await expect.element(getSearchBox(screen)).toHaveValue(searchText);

    await getSearchBox(screen).fill(text);
    await userEvent.keyboard('{Enter}');

    await expect.element(getSearchBox(screen)).toHaveValue(searchText);
    expect(screen.router.state.location.href).toBe(url);
  },
);

it('opens a link with a search: the box and the request hold it, and no pill repeats it', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderRoute({
    url: '/?q=100%25_acme',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });

  await expect
    .element(screen.getByRole('heading', { name: 'Acme' }))
    .toBeVisible();
  await expect.element(getSearchBox(screen)).toHaveValue('100%_acme');
  expect(requests).toHaveLength(1);
  expect(requests[0]?.get('q')).toBe('100%_acme');
  expect(
    screen.getByRole('region', { name: 'Applied filters' }).all(),
  ).toHaveLength(0);
});

it('takes no more than 100 characters in the search box', async () => {
  const screen = await renderHome([
    answersJobApplications(pageOf({ content: [ACME] })),
  ]);

  await getSearchBox(screen).click();
  await userEvent.keyboard('a'.repeat(101));

  await expect.element(getSearchBox(screen)).toHaveValue('a'.repeat(100));
});

it("clears the search with the box's ✕ at once, from page 1, keeping the Statuses and focusing the box", async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME], totalElements: 30 }),
  );
  const screen = await renderRoute({
    url: '/?q=acme&status=interview&page=2',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  const clearSearchButton = screen.getByRole('button', {
    name: 'Clear search',
  });
  await expect.poll(() => requests).toHaveLength(1);

  await clearSearchButton.click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?status=interview');
  expect(requests[1]?.has('q')).toBe(false);
  expect(requests[1]?.get('page')).toBe('0');
  await expect.element(getSearchBox(screen)).toHaveValue('');
  await expect.element(getSearchBox(screen)).toHaveFocus();
  expect(clearSearchButton.all()).toHaveLength(0);
});

it("clears the search on Escape as the box's ✕ does: from page 1, keeping the Statuses and the focus", async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME], totalElements: 30 }),
  );
  const screen = await renderRoute({
    url: '/?q=acme&status=interview&page=2',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  await expect.poll(() => requests).toHaveLength(1);
  await getSearchBox(screen).click();

  await userEvent.keyboard('{Escape}');

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?status=interview');
  expect(requests[1]?.has('q')).toBe(false);
  expect(requests[1]?.get('page')).toBe('0');
  await expect.element(getSearchBox(screen)).toHaveValue('');
  await expect.element(getSearchBox(screen)).toHaveFocus();
});

it('does nothing on Escape in a box just emptied, whose search still waits for the pause in typing', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderRoute({
    url: '/?q=acme',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  await expect.poll(() => requests).toHaveLength(1);
  const endTypingPause = await typeSearchAndHold({
    box: getSearchBox(screen),
    text: '',
  });

  await userEvent.keyboard('{Escape}');

  await new Promise((resolve) => {
    setTimeout(resolve, SEARCH_SETTLE_MS);
  });
  expect(screen.router.state.location.href).toBe('/?q=acme');
  expect(requests).toHaveLength(1);
  endTypingPause();
  await expect.poll(() => requests).toHaveLength(2);
  expect(requests[1]?.has('q')).toBe(false);
});

it('keeps the search on an Escape that ends the composition of an input method', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderRoute({
    url: '/?q=acme',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  await expect.poll(() => requests).toHaveLength(1);

  getSearchBox(screen)
    .element()
    .dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        isComposing: true,
        bubbles: true,
        cancelable: true,
      }),
    );

  await new Promise((resolve) => {
    setTimeout(resolve, SEARCH_SETTLE_MS);
  });
  await expect.element(getSearchBox(screen)).toHaveValue('acme');
  expect(requests).toHaveLength(1);
});

it('puts the previous search back in the box with the back button, over text typed since', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderRoute({
    url: '/?q=acme',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  await getSearchBox(screen).fill('globex');
  await userEvent.keyboard('{Enter}');
  // Its request comes once the new view is drawn, later than the URL.
  await expect.poll(() => requests).toHaveLength(2);
  await getSearchBox(screen).fill('init');

  const backResolved = nextResolvedLocation(screen.router);
  screen.router.history.back();

  expect((await backResolved).href).toBe('/?q=acme');
  await expect.element(getSearchBox(screen)).toHaveValue('acme');
});

it.each([
  { url: '/?q=acme&status=interview', typed: 'globex' },
  { url: '/?status=interview', typed: 'acme' },
])(
  'empties the search box with "Clear filters" on $url, with "$typed" just typed in it',
  async ({ url, typed }) => {
    const { requests, handler } = recordsListRequests(
      pageOf({ content: [ACME] }),
    );
    const screen = await renderRoute({
      url,
      handlers: [answersRefresh, answersCurrentUser, handler],
    });
    await getSearchBox(screen).fill(typed);

    await screen
      .getByRole('region', { name: 'Applied filters' })
      .getByRole('button', { name: 'Clear filters' })
      .click();

    await new Promise((resolve) => {
      setTimeout(resolve, SEARCH_SETTLE_MS);
    });
    expect(screen.router.state.location.href).toBe('/');
    expect(requests.at(-1)?.has('q')).toBe(false);
    await expect.element(getSearchBox(screen)).toHaveValue('');
  },
);

it.each(['2024', '1e3', '1.0', '007', 'true', 'null', '"acme"', '[1]'])(
  'searches for %s as typed, and again from the link it leaves',
  async (searchText) => {
    const { requests, handler } = recordsListRequests(
      pageOf({ content: [ACME] }),
    );
    const handlers = [answersRefresh, answersCurrentUser, handler];
    const screen = await renderRoute({ url: '/', handlers });
    await expect.poll(() => requests).toHaveLength(1);

    await getSearchBox(screen).fill(searchText);
    await userEvent.keyboard('{Enter}');

    await expect.poll(() => requests).toHaveLength(2);
    expect(requests[1]?.get('q')).toBe(searchText);
    const link = screen.router.state.location.href;
    expect(link).toBe(`/?${new URLSearchParams({ q: searchText })}`);
    await screen.unmount();

    const reopened = await renderRoute({ url: link, handlers });

    await expect.element(getSearchBox(reopened)).toHaveValue(searchText);
    await expect.poll(() => requests).toHaveLength(3);
    expect(requests[2]?.get('q')).toBe(searchText);
  },
);

it.each([
  {
    action: 'Enter on the same search',
    url: '/?q=acme&page=2',
    act: async (screen: Screen) => {
      await getSearchBox(screen).click();
      await userEvent.keyboard('{Enter}');
    },
  },
  {
    action: 'the ✕ on text never applied',
    url: '/?page=2',
    act: async (screen: Screen) => {
      await getSearchBox(screen).fill('acme');
      await screen.getByRole('button', { name: 'Clear search' }).click();
    },
  },
  {
    action: 'Escape on text never applied',
    url: '/?page=2',
    act: async (screen: Screen) => {
      const endTypingPause = await typeSearchAndHold({
        box: getSearchBox(screen),
        text: 'acme',
      });
      await userEvent.keyboard('{Escape}');
      await expect.element(getSearchBox(screen)).toHaveValue('');
      endTypingPause();
    },
  },
])('stays on the page after $action', async ({ url, act }) => {
  const { requests, handler } = recordsPagedRequests();
  const screen = await renderRoute({
    url,
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  await expect
    .element(screen.getByRole('heading', { name: 'Company on page 2' }))
    .toBeVisible();

  await act(screen);

  await new Promise((resolve) => {
    setTimeout(resolve, SEARCH_SETTLE_MS);
  });
  expect(screen.router.state.location.href).toBe(url);
  expect(requests).toHaveLength(1);
});

it('shows the last search sent, though an earlier one is answered after it', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let hasFirstSearchArrived = false;
  const screen = await renderHome([
    http.get('/api/job-applications', async ({ request, response }) => {
      const searchText = new URL(request.url).searchParams.get('q');
      if (searchText === 'acme') {
        hasFirstSearchArrived = true;
        await answerAllowed;
      }
      return response(200).json(
        pageOf({ content: [searchText === 'globex' ? GLOBEX : ACME] }),
      );
    }),
  ]);
  await getSearchBox(screen).fill('acme');
  await userEvent.keyboard('{Enter}');
  await expect.poll(() => hasFirstSearchArrived).toBe(true);
  await waitForViewTransition();
  await getSearchBox(screen).fill('globex');
  await userEvent.keyboard('{Enter}');
  const globexCard = screen.getByRole('heading', { name: 'Globex' });
  await expect.element(globexCard).toBeVisible();

  allowAnswer();

  await new Promise((resolve) => {
    setTimeout(resolve, SEARCH_SETTLE_MS);
  });
  await expect.element(globexCard).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Acme' }).all()).toHaveLength(0);
  await expect.element(getSearchBox(screen)).toHaveValue('globex');
});

it('says when no Job Application matches the search, and clears it from there, focusing the box', async () => {
  const screen = await renderRoute({
    url: '/?q=nowhere',
    handlers: [answersRefresh, answersCurrentUser, answersNoSearchMatches],
  });
  await expect
    .element(
      screen.getByText('No job applications match “nowhere”.', { exact: true }),
    )
    .toBeVisible();

  await pressEmptyStateButton({ screen, name: 'Clear search' });

  await expect
    .element(screen.getByRole('heading', { name: 'Acme' }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
  await expect.element(getSearchBox(screen)).toHaveValue('');
  await expect.element(getSearchBox(screen)).toHaveFocus();
});

it('says when no Job Application matches the search and the filters together, and clears both from there', async () => {
  const screen = await renderRoute({
    url: '/?q=nowhere&important=true',
    handlers: [answersRefresh, answersCurrentUser, answersNoSearchMatches],
  });
  await expect
    .element(
      screen.getByText(
        'No job applications match “nowhere” and these filters.',
        {
          exact: true,
        },
      ),
    )
    .toBeVisible();

  await pressEmptyStateButton({ screen, name: 'Clear filters' });

  await expect
    .element(screen.getByRole('heading', { name: 'Acme' }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
  await expect.element(getSearchBox(screen)).toHaveValue('');
});

it('wraps a search of 100 characters without a space in the message, in a 350px window', async () => {
  await setViewport({ width: 350 });
  const longSearch = 'w'.repeat(100);
  const screen = await renderRoute({
    url: `/?q=${longSearch}`,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersJobApplications(pageOf({ content: [] })),
    ],
  });

  await expect
    .element(
      screen.getByText(`No job applications match “${longSearch}”.`, {
        exact: true,
      }),
    )
    .toBeVisible();
  const { scrollWidth, clientWidth } = document.documentElement;
  expect(scrollWidth).toBe(clientWidth);
});

it('sorts by last updated from page 1, stalest first', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME], totalElements: 30 }),
  );
  const screen = await renderRoute({
    url: '/?page=2',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  await expect.poll(() => requests).toHaveLength(1);

  await screen.getByRole('combobox', { name: 'Sort by' }).click();
  await screen.getByRole('option', { name: 'Last Updated' }).click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?sort=updatedAt');
  expect(requests[1]?.getAll('sort')).toEqual(['updatedAt,asc']);
  expect(requests[1]?.get('page')).toBe('0');
  await expect
    .element(screen.getByRole('combobox', { name: 'Sort by' }))
    .toHaveTextContent('Last Updated');
});

it('keeps the sort and asks for no new list on Enter right after Escape in "Sort by"', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME], totalElements: 30 }),
  );
  const screen = await renderRoute({
    url: '/?page=2',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  await expect.poll(() => requests).toHaveLength(1);
  screen.getByRole('combobox', { name: 'Sort by' }).element().focus();
  await userEvent.keyboard('{ArrowDown}');
  await expect
    .element(screen.getByRole('option', { name: 'Applied On' }))
    .toHaveFocus();
  await userEvent.keyboard('{ArrowDown}');
  await expect
    .element(screen.getByRole('option', { name: 'Company' }))
    .toHaveFocus();
  const { expectClosingHeld, finishClosing } = await holdClosing(
    getSelectPopup(screen),
  );
  await userEvent.keyboard('{Escape}');
  await expectClosingHeld();

  await userEvent.keyboard('{Enter}');

  finishClosing();
  await expect.element(screen.getByRole('listbox')).not.toBeInTheDocument();
  expect(screen.router.state.location.href).toBe('/?page=2');

  // The next request is the direction's, so Enter sent none before it.
  await screen.getByRole('button', { name: 'Sort ascending' }).click();
  await expect.poll(() => requests.at(-1)?.get('sort')).toBe('appliedOn,asc');
  expect(requests).toHaveLength(2);
});

it('reverses the sort from page 1, and names the toggle for what pressing it does', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME], totalElements: 30 }),
  );
  const screen = await renderRoute({
    url: '/?page=2',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  await expect.poll(() => requests).toHaveLength(1);
  await expect
    .element(screen.getByRole('combobox', { name: 'Sort by' }))
    .toHaveTextContent('Applied On');

  await screen.getByRole('button', { name: 'Sort ascending' }).click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?direction=asc');
  expect(requests[1]?.getAll('sort')).toEqual(['appliedOn,asc']);
  expect(requests[1]?.get('page')).toBe('0');

  await screen.getByRole('button', { name: 'Sort descending' }).click();

  await expect.poll(() => requests).toHaveLength(3);
  expect(screen.router.state.location.href).toBe('/');
  expect(requests[2]?.getAll('sort')).toEqual(['appliedOn,desc']);
});

it('moves to the first, previous, next and last page, saying which page of how many is shown', async () => {
  const { requests, handler } = recordsPagedRequests();
  const screen = await renderRoute({
    url: '/',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  const pages = screen.getByRole('navigation', { name: 'Pages' });
  const first = pages.getByRole('button', { name: 'First page' });
  const previous = pages.getByRole('button', { name: 'Previous page' });
  const next = pages.getByRole('button', { name: 'Next page' });
  const last = pages.getByRole('button', { name: 'Last page' });

  await expect.element(pages).toHaveTextContent('Page 1 of 3');
  await expect.element(first).toBeDisabled();
  await expect.element(previous).toBeDisabled();

  await next.click();

  await expect
    .element(screen.getByRole('heading', { name: 'Company on page 2' }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/?page=2');
  expect(requests.at(-1)?.get('page')).toBe('1');
  await expect.element(pages).toHaveTextContent('Page 2 of 3');

  await last.click();

  await expect
    .element(screen.getByRole('heading', { name: 'Company on page 3' }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/?page=3');
  await expect.element(pages).toHaveTextContent('Page 3 of 3');
  await expect.element(next).toBeDisabled();
  await expect.element(last).toBeDisabled();

  await previous.click();

  await expect
    .element(screen.getByRole('heading', { name: 'Company on page 2' }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/?page=2');

  await first.click();

  await expect
    .element(screen.getByRole('heading', { name: 'Company on page 1' }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});

it('moves a link past the last page to the last page, in place of the link and without a toast', async () => {
  const { requests, handler } = recordsPagedRequests();
  const screen = await renderRoute({
    url: '/?status=interview&page=9',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });

  await expect
    .element(screen.getByRole('heading', { name: 'Company on page 3' }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/?status=interview&page=3');
  expect(requests.at(-1)?.get('page')).toBe('2');
  expect(getToasts(screen).all()).toHaveLength(0);
  expect(screen.router.history.length).toBe(1);
});

it('leaves a link past the last page alone when nothing matches', async () => {
  const { requests, handler } = recordsListRequests(pageOf({ content: [] }));
  const screen = await renderRoute({
    url: '/?status=offer&page=9',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });

  await expect
    .element(
      screen.getByText('None of your job applications match these filters.', {
        exact: true,
      }),
    )
    .toBeVisible();
  expect(requests).toHaveLength(1);
  expect(screen.router.state.location.href).toBe('/?status=offer&page=9');
});

it('shows the default view for a link with nonsense in it, cleaning the URL without a toast', async () => {
  const { requests, handler } = recordsListRequests(
    pageOf({ content: [ACME] }),
  );
  const screen = await renderRoute({
    url: '/?status=pending&sort=createdAt&direction=up&page=abc',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });

  await expect
    .element(screen.getByRole('heading', { name: 'Acme' }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
  expect(requests).toHaveLength(1);
  expect(requests[0]?.has('status')).toBe(false);
  expect(requests[0]?.getAll('sort')).toEqual(['appliedOn,desc']);
  expect(requests[0]?.get('page')).toBe('0');
  expect(getToasts(screen).all()).toHaveLength(0);
});

it('goes back to the previous view with the back button', async () => {
  const { handler } = recordsPagedRequests();
  const screen = await renderRoute({
    url: '/?status=interview',
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
  await screen.getByRole('button', { name: 'Next page' }).click();
  await expect
    .element(screen.getByRole('heading', { name: 'Company on page 2' }))
    .toBeVisible();

  const backResolved = nextResolvedLocation(screen.router);
  screen.router.history.back();

  expect((await backResolved).href).toBe('/?status=interview');
  await expect
    .element(screen.getByRole('heading', { name: 'Company on page 1' }))
    .toBeVisible();
  await expect.element(getStatusFilter(screen)).toHaveTextContent('Interview');
});

it("keeps the previous page's cards and count, dimmed and busy, while the next page loads", async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      http.get('/api/job-applications', async ({ request, response }) => {
        const { number, page } = pageAskedFor(
          new URL(request.url).searchParams,
        );
        if (number > 0) {
          await answerAllowed;
        }
        return response(200).json(page);
      }),
    ],
  });
  const list = screen.getByRole('list', { name: 'Job applications' });
  const count = screen.getByText('30 job applications', { exact: true });
  await expect
    .element(list.getByRole('heading', { name: 'Company on page 1' }))
    .toBeVisible();

  await screen.getByRole('button', { name: 'Next page' }).click();

  await expect.element(list).toHaveAttribute('aria-busy', 'true');
  await expect
    .element(list.getByRole('heading', { name: 'Company on page 1' }))
    .toBeVisible();
  await expect
    .poll(() => Number(getComputedStyle(list.element()).opacity))
    .toBeLessThan(1);
  await expect
    .poll(() => Number(getComputedStyle(count.element()).opacity))
    .toBeLessThan(1);
  expect(screen.router.state.location.href).toBe('/?page=2');

  allowAnswer();

  await expect
    .element(list.getByRole('heading', { name: 'Company on page 2' }))
    .toBeVisible();
  await expect.element(list).not.toHaveAttribute('aria-busy');
});

it('shows the error state in place of the previous page\'s cards when the next page fails, and loads it on "Try again"', async () => {
  let pageTwoRequestCount = 0;
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      http.get('/api/job-applications', ({ request, response }) => {
        const { number, page } = pageAskedFor(
          new URL(request.url).searchParams,
        );
        if (number > 0) {
          pageTwoRequestCount += 1;
          if (pageTwoRequestCount === 1) {
            return response(500).json(SERVER_ERROR, {
              headers: problemHeaders,
            });
          }
        }
        return response(200).json(page);
      }),
    ],
  });
  await expect
    .element(screen.getByRole('heading', { name: 'Company on page 1' }))
    .toBeVisible();

  await screen.getByRole('button', { name: 'Next page' }).click();

  const failure = screen.getByText("Couldn't load your job applications.", {
    exact: true,
  });
  await expect.element(failure).toBeVisible();
  expect(
    screen.getByRole('heading', { name: 'Company on page 1' }).all(),
  ).toHaveLength(0);
  expect(screen.router.state.location.href).toBe('/?page=2');

  await screen.getByRole('button', { name: 'Try again' }).click();

  await expect
    .element(screen.getByRole('heading', { name: 'Company on page 2' }))
    .toBeVisible();
  expect(failure.all()).toHaveLength(0);
});

it('keeps the cards on screen when refetching them on switching back to the tab fails', async () => {
  let requestCount = 0;
  const screen = await renderHome([
    http.get('/api/job-applications', ({ response }) => {
      requestCount += 1;
      return requestCount === 1
        ? response(200).json(pageOf({ content: [ACME] }))
        : response(500).json(SERVER_ERROR, { headers: problemHeaders });
    }),
  ]);
  await expect
    .element(screen.getByRole('heading', { name: 'Acme' }))
    .toBeVisible();

  switchBackToTab();

  await expect.poll(() => requestCount).toBe(2);
  await expect
    .element(screen.getByRole('heading', { name: 'Acme' }))
    .toBeVisible();
  expect(
    screen
      .getByText("Couldn't load your job applications.", { exact: true })
      .all(),
  ).toHaveLength(0);
});

it('says when no Job Application matches the filtered Statuses, and clears the filters from there, loading the rest without claiming there are none', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderRoute({
    url: '/?status=offer,accepted',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      http.get('/api/job-applications', async ({ request, response }) => {
        if (new URL(request.url).searchParams.has('status')) {
          return response(200).json(pageOf({ content: [] }));
        }
        await answerAllowed;
        return response(200).json(pageOf({ content: [ACME] }));
      }),
    ],
  });
  const noneMatch = screen.getByText(
    'None of your job applications match these filters.',
    { exact: true },
  );
  await expect.element(noneMatch).toBeVisible();

  await pressEmptyStateButton({ screen, name: 'Clear filters' });

  await expect
    .element(screen.getByRole('list', { name: 'Job applications' }))
    .toHaveAttribute('aria-busy', 'true');
  expect(noneMatch.all()).toHaveLength(0);
  expect(
    screen
      .getByText("You haven't added any job applications yet.", {
        exact: true,
      })
      .all(),
  ).toHaveLength(0);
  expect(screen.router.state.location.href).toBe('/');

  allowAnswer();

  await expect
    .element(screen.getByRole('heading', { name: 'Acme' }))
    .toBeVisible();
});
