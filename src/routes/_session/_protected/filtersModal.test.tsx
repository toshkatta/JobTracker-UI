import { expect, it } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';

import {
  holdClosing,
  spyOnViewTransitions,
  waitForViewTransition,
} from '@/test/animations.ts';
import { clickAtOnce } from '@/test/clickAtOnce.ts';
import { fakeClock } from '@/test/fakeClock.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import { ACME, ACME_PATH, pageOf } from '@/test/jobApplications.ts';
import { answersCurrentUser, answersRefresh } from '@/test/logIn.ts';
import { expectStaysOpen } from '@/test/modals.ts';
import { nextResolvedLocation } from '@/test/navigation.ts';
import { answersNotes } from '@/test/notes.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { typeSearchAndHold } from '@/test/typingPause.ts';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

// The browser shows times in Sofia, two hours ahead of the URL's UTC.
const RANGE_SEARCH = {
  appliedFrom: '2026-12-01T07:00Z',
  appliedTo: '2026-12-10T15:00Z',
};
const RANGE_URL = `/?appliedFrom=${RANGE_SEARCH.appliedFrom}&appliedTo=${RANGE_SEARCH.appliedTo}`;
// A date typed into either end, and the start of the range below.
const DATE_TEXT = '1 Dec 2026, 09:00';
const TO_TEXT = '10 Dec 2026, 17:00';
const RANGE_TEXT = `${DATE_TEXT} – ${TO_TEXT}`;
// As the API takes it: the end is exclusive, so a minute after "To".
const SENT_FROM = '2026-12-01T07:00:00.000Z';
const SENT_BEFORE = '2026-12-10T15:01:00.000Z';

// Renders the list at `url`, and keeps each list request's query.
async function renderList(
  url: string,
  { detailAllowed }: { detailAllowed?: Promise<void> } = {},
) {
  const requests: URLSearchParams[] = [];
  const screen = await renderRoute({
    url,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      http.get('/api/job-applications', ({ request, response }) => {
        requests.push(new URL(request.url).searchParams);
        return response(200).json(
          pageOf({ content: [ACME], totalElements: 30 }),
        );
      }),
      http.get('/api/job-applications/{id}', async ({ response }) => {
        await detailAllowed;
        return response(200).json(ACME);
      }),
      answersNotes([]),
    ],
  });
  await expect
    .element(screen.getByRole('heading', { name: 'Acme' }))
    .toBeVisible();
  return { screen, requests };
}

function getMoreFilters(screen: Screen) {
  return screen.getByRole('button', { name: /^More filters/ });
}

function getAppliedFilters(screen: Screen) {
  return screen.getByRole('region', { name: 'Applied filters' });
}

async function openFilters(screen: Screen) {
  await getMoreFilters(screen).click();
  const modal = screen.getByRole('dialog', { name: 'Filters' });
  await expect.element(modal).toBeVisible();
  const appliedOn = modal.getByRole('group', { name: 'Applied On' });
  return {
    modal,
    from: appliedOn.getByRole('textbox', { name: 'From' }),
    to: appliedOn.getByRole('textbox', { name: 'To' }),
    getPreset: (name: string) => appliedOn.getByRole('button', { name }),
  };
}

async function apply(modal: Locator) {
  await modal.getByRole('button', { name: 'Apply' }).click();
}

// Long enough for a navigation that shouldn't happen to reach the URL.
const LATE_CHANGE_MS = 1000;

async function waitOutLateChanges() {
  await new Promise((resolve) => {
    setTimeout(resolve, LATE_CHANGE_MS);
  });
}

it('opens the filters modal from "More filters", leaving the URL as it was', async () => {
  const { screen, requests } = await renderList('/?page=2');

  const { from, to, getPreset } = await openFilters(screen);

  await expect.element(from).toHaveValue('');
  await expect.element(to).toHaveValue('');
  for (const name of ['Last 7 days', 'Last 30 days', 'Last 3 months']) {
    await expect
      .element(getPreset(name))
      .toHaveAttribute('aria-pressed', 'false');
  }
  expect(screen.router.state.location.href).toBe('/?page=2');
  expect(requests).toHaveLength(1);
});

it('filters by a range from page 1 on Apply, both ends included to the minute, and closes the modal', async () => {
  const { screen, requests } = await renderList('/?status=interview&page=2');
  const { modal, from, to } = await openFilters(screen);
  await from.fill(DATE_TEXT);
  await to.fill(TO_TEXT);

  await apply(modal);

  await expect.element(modal).not.toBeInTheDocument();
  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe(
    '/?status=interview&appliedFrom=2026-12-01T07:00Z&appliedTo=2026-12-10T15:00Z',
  );
  expect(requests[1]?.get('appliedOnFrom')).toBe(SENT_FROM);
  expect(requests[1]?.get('appliedOnBefore')).toBe(SENT_BEFORE);
  expect(requests[1]?.get('page')).toBe('0');
  await expect
    .element(getAppliedFilters(screen).getByRole('listitem').first())
    .toHaveTextContent('Status:Interview');
  await expect
    .element(getAppliedFilters(screen))
    .toMatchTextContent(`Applied On:${RANGE_TEXT}`);
  await expect.element(getMoreFilters(screen)).toHaveFocus();
});

it.each([
  {
    name: 'only a "From"',
    end: 'from',
    search: 'appliedFrom=2026-12-01T07:00Z',
    pill: 'Applied On:from 1 Dec 2026, 09:00',
    sent: { appliedOnFrom: SENT_FROM, appliedOnBefore: null },
  },
  {
    name: 'only a "To"',
    end: 'to',
    search: 'appliedTo=2026-12-01T07:00Z',
    pill: 'Applied On:until 1 Dec 2026, 09:00',
    sent: { appliedOnFrom: null, appliedOnBefore: '2026-12-01T07:01:00.000Z' },
  },
] as const)(
  'filters by $name, leaving the other end open',
  async ({ end, search, pill, sent }) => {
    const { screen, requests } = await renderList('/');
    const { modal, ...ends } = await openFilters(screen);
    await ends[end].fill(DATE_TEXT);

    await apply(modal);

    await expect.poll(() => requests).toHaveLength(2);
    expect(screen.router.state.location.href).toBe(`/?${search}`);
    expect(requests[1]?.get('appliedOnFrom')).toBe(sent.appliedOnFrom);
    expect(requests[1]?.get('appliedOnBefore')).toBe(sent.appliedOnBefore);
    await expect.element(getAppliedFilters(screen)).toMatchTextContent(pill);
  },
);

it('filters by a preset from that long before now, keeping its name in the URL and on its pill', async () => {
  fakeClock({ now: new Date('2026-12-15T10:30:30Z') });
  const { screen, requests } = await renderList('/');
  const { modal, getPreset } = await openFilters(screen);
  await getPreset('Last 7 days').click();

  await apply(modal);

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?applied=last-7-days');
  expect(requests[1]?.get('appliedOnFrom')).toBe('2026-12-08T10:30:00.000Z');
  expect(requests[1]?.has('appliedOnBefore')).toBe(false);
  await expect
    .element(getAppliedFilters(screen))
    .toMatchTextContent('Applied On:Last 7 days');
});

it.each(['Cancel', 'Escape'])(
  'changes neither the URL nor the request on %s, and forgets the draft',
  async (action) => {
    const { screen, requests } = await renderList('/?applied=last-7-days');
    const { modal, from, getPreset } = await openFilters(screen);
    await from.fill(DATE_TEXT);

    if (action === 'Cancel') {
      await modal.getByRole('button', { name: 'Cancel' }).click();
    } else {
      await userEvent.keyboard('{Escape}');
    }

    await expect.element(modal).not.toBeInTheDocument();
    expect(screen.router.state.location.href).toBe('/?applied=last-7-days');
    expect(requests).toHaveLength(1);

    await openFilters(screen);

    await expect.element(from).toHaveValue('');
    await expect
      .element(getPreset('Last 7 days'))
      .toHaveAttribute('aria-pressed', 'true');
  },
);

it('keeps the modal open with an error for a "To" before "From", applying nothing', async () => {
  const { screen, requests } = await renderList('/');
  const { modal, from, to } = await openFilters(screen);
  await from.fill('2 Dec 2026, 09:00');
  await to.fill(DATE_TEXT);

  await apply(modal);

  await expect
    .element(to)
    .toHaveAccessibleDescription('Must be on or after the start.');
  await expect.element(to).toHaveFocus();
  await expectStaysOpen(modal);
  expect(screen.router.state.location.href).toBe('/');
  expect(requests).toHaveLength(1);
});

it('opens a link with a range: the request, the pill, the count and the modal hold it', async () => {
  const { screen, requests } = await renderList(RANGE_URL);

  expect(requests).toHaveLength(1);
  expect(requests[0]?.get('appliedOnFrom')).toBe(SENT_FROM);
  expect(requests[0]?.get('appliedOnBefore')).toBe(SENT_BEFORE);
  expect(screen.router.state.location.href).toBe(RANGE_URL);
  await expect
    .element(getAppliedFilters(screen))
    .toMatchTextContent(`Applied On:${RANGE_TEXT}`);
  await expect
    .element(screen.getByRole('button', { name: 'More filters, 1 set' }))
    .toBeVisible();

  const { from, to } = await openFilters(screen);

  await expect.element(from).toHaveValue(DATE_TEXT);
  await expect.element(to).toHaveValue(TO_TEXT);
});

it('drops a range that ends before it starts from a link silently', async () => {
  const { screen, requests } = await renderList(
    '/?appliedFrom=2026-12-10T15:00Z&appliedTo=2026-12-01T07:00Z',
  );

  expect(screen.router.state.location.href).toBe('/');
  expect(requests[0]?.has('appliedOnFrom')).toBe(false);
  expect(requests[0]?.has('appliedOnBefore')).toBe(false);
  await expect
    .element(screen.getByRole('button', { name: 'More filters', exact: true }))
    .toBeVisible();
});

it("removes the range with its pill's ✕, from page 1, and moves focus to the button that opens it", async () => {
  const { screen, requests } = await renderList(`${RANGE_URL}&page=2`);

  await getAppliedFilters(screen)
    .getByRole('button', { name: `Remove ${RANGE_TEXT}` })
    .click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/');
  expect(requests[1]?.has('appliedOnFrom')).toBe(false);
  expect(requests[1]?.has('appliedOnBefore')).toBe(false);
  expect(getAppliedFilters(screen).all()).toHaveLength(0);
  await expect.element(getMoreFilters(screen)).toHaveFocus();
});

it("empties only the modal's fields with Clear, until Apply takes the range off", async () => {
  const { screen, requests } = await renderList(`${RANGE_URL}&status=offer`);
  const { modal, from, to } = await openFilters(screen);

  await modal.getByRole('button', { name: 'Clear' }).click();

  await expect.element(from).toHaveValue('');
  await expect.element(to).toHaveValue('');
  await waitOutLateChanges();
  expect(screen.router.state.location.search).toMatchObject(RANGE_SEARCH);
  expect(requests).toHaveLength(1);

  await apply(modal);

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?status=offer');
  expect(requests[1]?.has('appliedOnFrom')).toBe(false);
});

it('clears the range along with the other filters', async () => {
  const { screen, requests } = await renderList(`${RANGE_URL}&status=offer`);

  await getAppliedFilters(screen)
    .getByRole('button', { name: 'Clear filters' })
    .click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/');
  expect(requests[1]?.has('appliedOnFrom')).toBe(false);
});

it("restores the range with the detail page's back link", async () => {
  const { screen, requests } = await renderList(RANGE_URL);
  await screen.getByRole('link', { name: /^Acme/ }).click();
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();

  const listResolved = nextResolvedLocation(screen.router);
  await screen.getByRole('link', { name: 'Back to the list' }).click();

  expect((await listResolved).href).toBe(RANGE_URL);
  await expect
    .element(getAppliedFilters(screen))
    .toMatchTextContent(`Applied On:${RANGE_TEXT}`);
  expect(requests.at(-1)?.get('appliedOnFrom')).toBe(SENT_FROM);
});

// Animated, the change would draw the cards over the closing modal.
it('changes the list as soon as Apply is pressed, without animating it over the closing modal', async () => {
  const { screen, requests } = await renderList('/');
  const { modal, getPreset } = await openFilters(screen);
  await getPreset('Last 7 days').click();
  const { expectClosingHeld, finishClosing } = await holdClosing(modal);
  const startTransition = spyOnViewTransitions();

  await apply(modal);
  await expectClosingHeld();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?applied=last-7-days');
  expect(startTransition).not.toHaveBeenCalled();

  finishClosing();
  await expect.element(modal).not.toBeInTheDocument();
});

it('opens a Job Application chosen while the modal closes, and leads back to the filtered list', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const { screen, requests } = await renderList('/', {
    detailAllowed: answerAllowed,
  });
  const { modal, getPreset } = await openFilters(screen);
  await getPreset('Last 7 days').click();
  const { expectClosingHeld, finishClosing } = await holdClosing(modal);
  await apply(modal);
  await expectClosingHeld();
  await expect.poll(() => requests).toHaveLength(2);

  clickAtOnce(screen.getByRole('link', { name: /^Acme/ }));
  await expect
    .poll(() => screen.router.state.location.pathname)
    .toBe(ACME_PATH);
  finishClosing();
  await waitOutLateChanges();
  expect(screen.router.state.location.pathname).toBe(ACME_PATH);

  allowAnswer();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();

  await screen.getByRole('link', { name: 'Back to the list' }).click();

  await expect
    .poll(() => screen.router.state.location.href)
    .toBe('/?applied=last-7-days');
});

it.each([
  { opener: 'More filters', modalName: 'Filters' },
  { opener: 'New job application', modalName: 'New job application' },
])(
  'searches for text typed just before "$opener" without animating the list over the modal',
  async ({ opener, modalName }) => {
    const { screen, requests } = await renderList('/');
    const startTransition = spyOnViewTransitions();
    const endTypingPause = await typeSearchAndHold({
      box: screen.getByRole('textbox', { name: 'Search' }),
      text: 'acme',
    });
    await screen.getByRole('button', { name: opener }).click();
    const modal = screen.getByRole('dialog', { name: modalName });
    await expect.element(modal).toBeVisible();

    endTypingPause();

    await expect.poll(() => requests.at(-1)?.get('q')).toBe('acme');
    expect(startTransition).not.toHaveBeenCalled();
    await expectStaysOpen(modal);
  },
);

it('closes with the back button when that leads to another view of the list, dropping the draft', async () => {
  const { screen, requests } = await renderList('/?applied=last-7-days');
  await getAppliedFilters(screen)
    .getByRole('button', { name: 'Remove Last 7 days' })
    .click();
  await expect.poll(() => requests).toHaveLength(2);
  await waitForViewTransition();
  const { modal, from, getPreset } = await openFilters(screen);
  await from.fill(DATE_TEXT);

  const backResolved = nextResolvedLocation(screen.router);
  screen.router.history.back();

  expect((await backResolved).href).toBe('/?applied=last-7-days');
  await expect.element(modal).not.toBeInTheDocument();

  await openFilters(screen);

  await expect.element(from).toHaveValue('');
  await expect
    .element(getPreset('Last 7 days'))
    .toHaveAttribute('aria-pressed', 'true');
});

it('takes back an applied range as one step, even while the modal closes', async () => {
  const { screen, requests } = await renderList('/?status=interview');
  const { modal, getPreset } = await openFilters(screen);
  await getPreset('Last 3 months').click();
  const { expectClosingHeld, finishClosing } = await holdClosing(modal);
  await apply(modal);
  await expectClosingHeld();
  await expect.poll(() => requests).toHaveLength(2);

  const backResolved = nextResolvedLocation(screen.router);
  screen.router.history.back();

  expect((await backResolved).href).toBe('/?status=interview');
  finishClosing();
  await expect.element(modal).not.toBeInTheDocument();
  expect(screen.router.state.location.href).toBe('/?status=interview');
  await expect
    .element(screen.getByRole('button', { name: 'More filters', exact: true }))
    .toBeVisible();
});
