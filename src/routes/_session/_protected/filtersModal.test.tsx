import { describe, expect, it } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';

import { NO_BREAK_SPACE } from '@/shared/text/characters.ts';
import {
  holdClosing,
  spyOnViewTransitions,
  waitForViewTransition,
} from '@/test/animations.ts';
import { clickAtOnce } from '@/test/clickAtOnce.ts';
import { fakeClock } from '@/test/fakeClock.ts';
import { waitTwoFrames } from '@/test/frames.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import { ACME, ACME_PATH, pageOf } from '@/test/jobApplications.ts';
import { answersCurrentUser, answersRefresh } from '@/test/logIn.ts';
import { expectStaysOpen, isDrawnOver } from '@/test/modals.ts';
import { nextResolvedLocation } from '@/test/navigation.ts';
import { answersNotes } from '@/test/notes.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { pasteOver, typeOver } from '@/test/replaceText.ts';
import { typeSearchAndHold } from '@/test/typingPause.ts';
import { setViewport } from '@/test/viewport.ts';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

// The browser shows times in Sofia, two hours ahead of the URL's UTC.
const FROM_PARAM = '2026-12-01T07:00Z';
const TO_PARAM = '2026-12-10T15:00Z';
const APPLIED_RANGE_URL = `/?appliedFrom=${FROM_PARAM}&appliedTo=${TO_PARAM}`;
const UPDATED_RANGE_URL = `/?updatedFrom=${FROM_PARAM}&updatedTo=${TO_PARAM}`;
// A date typed into either end, and the start of the range below.
const DATE_TEXT = '1 Dec 2026, 09:00';
const TO_TEXT = '10 Dec 2026, 17:00';
const RANGE_TEXT = `${DATE_TEXT} – ${TO_TEXT}`;
// As the API takes it: the end is exclusive, so a minute after "To".
const SENT_FROM = '2026-12-01T07:00:00.000Z';
const SENT_BEFORE = '2026-12-10T15:01:00.000Z';

const SALARY_RANGE_URL = '/?salaryMin=60000&salaryMax=80000';
const SALARY_RANGE_TEXT = '€60 000 – €80 000';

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
  return {
    modal,
    appliedOn: getRange({ modal, name: 'Applied On' }),
    lastUpdated: getRange({ modal, name: 'Last Updated' }),
    salary: getSalaryRange(modal),
    importantNote: modal.getByRole('checkbox', {
      name: 'Has an important note',
    }),
  };
}

function getRange({ modal, name }: { modal: Locator; name: string }) {
  const range = modal.getByRole('group', { name });
  return {
    from: range.getByRole('textbox', { name: 'From' }),
    to: range.getByRole('textbox', { name: 'To' }),
    getPreset: (preset: string) => range.getByRole('button', { name: preset }),
  };
}

function getSalaryRange(modal: Locator) {
  const group = modal.getByRole('group', { name: 'Salary' });
  return {
    group,
    min: group.getByRole('textbox', { name: 'Minimum' }),
    max: group.getByRole('textbox', { name: 'Maximum' }),
  };
}

function getSentSalaries(request: URLSearchParams | undefined) {
  return Object.fromEntries(
    [...(request ?? [])].filter(([key]) => key.startsWith('salary')),
  );
}

// Both date ranges' params, so a test also sees one sent for the wrong range.
function getSentBounds(request: URLSearchParams | undefined) {
  return Object.fromEntries(
    [...(request ?? [])].filter(([key]) => /(From|Before)$/.test(key)),
  );
}

const APPLIED_ON_PRESETS = ['Last 7 days', 'Last 30 days', 'Last 3 months'];
const LAST_UPDATED_PRESETS = [
  'Over a week ago',
  'Over 2 weeks ago',
  'Over a month ago',
];

function getPresetBoxes({
  range,
  names,
}: {
  range: ReturnType<typeof getRange>;
  names: string[];
}) {
  return names.map((name) =>
    range.getPreset(name).element().getBoundingClientRect(),
  );
}

function countRows(boxes: DOMRect[]) {
  return new Set(boxes.map(({ top }) => top)).size;
}

// On one line, only the short labels are equally wide.
function isShortened(boxes: DOMRect[]) {
  const widths = boxes.map(({ width }) => width);
  return Math.max(...widths) - Math.min(...widths) < 1;
}

// Something drawn over the element, such as a row of buttons, would be hit
// instead of it.
function isUncovered(element: Element) {
  const { left, top, width, bottom } = element.getBoundingClientRect();
  return [top + 1, bottom - 1].every((y) => {
    const hit = document.elementFromPoint(left + width / 2, y);
    return hit !== null && element.contains(hit);
  });
}

const UNREADABLE_DATE = 'Enter a date, like 2 Dec 2026, 09:30.';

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

  const { appliedOn } = await openFilters(screen);

  await expect.element(appliedOn.from).toHaveValue('');
  await expect.element(appliedOn.to).toHaveValue('');
  for (const name of ['Last 7 days', 'Last 30 days', 'Last 3 months']) {
    await expect
      .element(appliedOn.getPreset(name))
      .toHaveAttribute('aria-pressed', 'false');
  }
  expect(screen.router.state.location.href).toBe('/?page=2');
  expect(requests).toHaveLength(1);
});

describe.each([
  {
    name: 'Applied On',
    field: 'appliedOn',
    rangeUrl: APPLIED_RANGE_URL,
    fromKey: 'appliedOnFrom',
    beforeKey: 'appliedOnBefore',
    preset: {
      name: 'Last 7 days',
      url: '/?applied=last-7-days',
      sent: { appliedOnFrom: '2026-12-08T10:30:00.000Z' },
    },
  },
  {
    name: 'Last Updated',
    field: 'lastUpdated',
    rangeUrl: UPDATED_RANGE_URL,
    fromKey: 'updatedAtFrom',
    beforeKey: 'updatedAtBefore',
    preset: {
      name: 'Over 2 weeks ago',
      url: '/?updated=over-2-weeks',
      sent: { updatedAtBefore: '2026-12-01T10:30:00.000Z' },
    },
  },
] as const)(
  'the $name range',
  ({ name, field, rangeUrl, fromKey, beforeKey, preset }) => {
    it('filters from page 1 on Apply, both ends included to the minute, and closes the modal', async () => {
      const { screen, requests } = await renderList(
        '/?status=interview&page=2',
      );
      const { modal, [field]: range } = await openFilters(screen);
      await range.from.fill(DATE_TEXT);
      await range.to.fill(TO_TEXT);

      await apply(modal);

      await expect.element(modal).not.toBeInTheDocument();
      await expect.poll(() => requests).toHaveLength(2);
      expect(screen.router.state.location.href).toBe(
        rangeUrl.replace('?', '?status=interview&'),
      );
      expect(getSentBounds(requests[1])).toEqual({
        [fromKey]: SENT_FROM,
        [beforeKey]: SENT_BEFORE,
      });
      expect(requests[1]?.get('page')).toBe('0');
      await expect
        .element(getAppliedFilters(screen))
        .toMatchTextContent(`Status:Interview${name}:${RANGE_TEXT}`);
      await expect.element(getMoreFilters(screen)).toHaveFocus();
    });

    it('filters by a preset relative to now, keeping its name in the URL and on its pill', async () => {
      fakeClock({ now: new Date('2026-12-15T10:30:30Z') });
      const { screen, requests } = await renderList('/');
      const { modal, [field]: range } = await openFilters(screen);
      await range.getPreset(preset.name).click();

      await apply(modal);

      await expect.poll(() => requests).toHaveLength(2);
      expect(screen.router.state.location.href).toBe(preset.url);
      expect(getSentBounds(requests[1])).toEqual(preset.sent);
      await expect
        .element(getAppliedFilters(screen))
        .toMatchTextContent(`${name}:${preset.name}`);
    });

    it('keeps the modal open with an error for a "To" before "From", applying nothing', async () => {
      const { screen, requests } = await renderList('/');
      const { modal, [field]: range } = await openFilters(screen);
      await range.from.fill('2 Dec 2026, 09:00');
      await range.to.fill(DATE_TEXT);

      await apply(modal);

      await expect
        .element(range.to)
        .toHaveAccessibleDescription('Must be on or after the start.');
      await expect.element(range.to).toHaveFocus();
      await expectStaysOpen(modal);
      expect(screen.router.state.location.href).toBe('/');
      expect(requests).toHaveLength(1);
    });

    it('opens from a link: the request, the pill, the count and the modal hold it', async () => {
      const { screen, requests } = await renderList(rangeUrl);

      expect(requests).toHaveLength(1);
      expect(getSentBounds(requests[0])).toEqual({
        [fromKey]: SENT_FROM,
        [beforeKey]: SENT_BEFORE,
      });
      expect(screen.router.state.location.href).toBe(rangeUrl);
      await expect
        .element(getAppliedFilters(screen))
        .toMatchTextContent(`${name}:${RANGE_TEXT}`);
      await expect
        .element(screen.getByRole('button', { name: 'More filters, 1 set' }))
        .toBeVisible();

      const { [field]: range } = await openFilters(screen);

      await expect.element(range.from).toHaveValue(DATE_TEXT);
      await expect.element(range.to).toHaveValue(TO_TEXT);
    });
  },
);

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
    const { modal, appliedOn } = await openFilters(screen);
    await appliedOn[end].fill(DATE_TEXT);

    await apply(modal);

    await expect.poll(() => requests).toHaveLength(2);
    expect(screen.router.state.location.href).toBe(`/?${search}`);
    expect(requests[1]?.get('appliedOnFrom')).toBe(sent.appliedOnFrom);
    expect(requests[1]?.get('appliedOnBefore')).toBe(sent.appliedOnBefore);
    await expect.element(getAppliedFilters(screen)).toMatchTextContent(pill);
  },
);

it.each(['Cancel', 'Escape'])(
  'changes neither the URL nor the request on %s, and forgets the draft',
  async (action) => {
    const { screen, requests } = await renderList('/?applied=last-7-days');
    const { modal, appliedOn } = await openFilters(screen);
    await appliedOn.from.fill(DATE_TEXT);

    if (action === 'Cancel') {
      await modal.getByRole('button', { name: 'Cancel' }).click();
    } else {
      await userEvent.keyboard('{Escape}');
    }

    await expect.element(modal).not.toBeInTheDocument();
    expect(screen.router.state.location.href).toBe('/?applied=last-7-days');
    expect(requests).toHaveLength(1);

    await openFilters(screen);

    await expect.element(appliedOn.from).toHaveValue('');
    await expect
      .element(appliedOn.getPreset('Last 7 days'))
      .toHaveAttribute('aria-pressed', 'true');
  },
);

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
  const { screen, requests } = await renderList(`${APPLIED_RANGE_URL}&page=2`);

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
  const { screen, requests } = await renderList(
    `${APPLIED_RANGE_URL}&status=offer`,
  );
  const { modal, appliedOn } = await openFilters(screen);

  await modal.getByRole('button', { name: 'Clear' }).click();

  await expect.element(appliedOn.from).toHaveValue('');
  await expect.element(appliedOn.to).toHaveValue('');
  await waitOutLateChanges();
  expect(screen.router.state.location.search).toMatchObject({
    appliedFrom: FROM_PARAM,
    appliedTo: TO_PARAM,
  });
  expect(requests).toHaveLength(1);

  await apply(modal);

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?status=offer');
  expect(requests[1]?.has('appliedOnFrom')).toBe(false);
});

it('clears the range along with the other filters', async () => {
  const { screen, requests } = await renderList(
    `${APPLIED_RANGE_URL}&status=offer`,
  );

  await getAppliedFilters(screen)
    .getByRole('button', { name: 'Clear filters' })
    .click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/');
  expect(requests[1]?.has('appliedOnFrom')).toBe(false);
});

it("restores the range with the detail page's back link", async () => {
  const { screen, requests } = await renderList(APPLIED_RANGE_URL);
  await screen.getByRole('link', { name: /^Acme/ }).click();
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();

  const listResolved = nextResolvedLocation(screen.router);
  await screen.getByRole('link', { name: 'Back to the list' }).click();

  expect((await listResolved).href).toBe(APPLIED_RANGE_URL);
  await expect
    .element(getAppliedFilters(screen))
    .toMatchTextContent(`Applied On:${RANGE_TEXT}`);
  expect(requests.at(-1)?.get('appliedOnFrom')).toBe(SENT_FROM);
});

// Animated, the change would draw the cards over the closing modal.
it('changes the list as soon as Apply is pressed, without animating it over the closing modal', async () => {
  const { screen, requests } = await renderList('/');
  const { modal, appliedOn } = await openFilters(screen);
  await appliedOn.getPreset('Last 7 days').click();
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
  const { modal, appliedOn } = await openFilters(screen);
  await appliedOn.getPreset('Last 7 days').click();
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
  const { modal, appliedOn } = await openFilters(screen);
  await appliedOn.from.fill(DATE_TEXT);

  const backResolved = nextResolvedLocation(screen.router);
  screen.router.history.back();

  expect((await backResolved).href).toBe('/?applied=last-7-days');
  await expect.element(modal).not.toBeInTheDocument();

  await openFilters(screen);

  await expect.element(appliedOn.from).toHaveValue('');
  await expect
    .element(appliedOn.getPreset('Last 7 days'))
    .toHaveAttribute('aria-pressed', 'true');
});

it('takes back an applied range as one step, even while the modal closes', async () => {
  const { screen, requests } = await renderList('/?status=interview');
  const { modal, appliedOn } = await openFilters(screen);
  await appliedOn.getPreset('Last 3 months').click();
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

it('offers a Last Updated range after Applied On, with its own presets', async () => {
  const { screen } = await renderList('/');

  const { modal, lastUpdated } = await openFilters(screen);

  await expect
    .element(modal.getByRole('group').nth(0))
    .toHaveAccessibleName('Applied On');
  await expect
    .element(modal.getByRole('group').nth(1))
    .toHaveAccessibleName('Last Updated');
  await expect.element(lastUpdated.from).toHaveValue('');
  await expect.element(lastUpdated.to).toHaveValue('');
  for (const name of [
    'Over a week ago',
    'Over 2 weeks ago',
    'Over a month ago',
  ]) {
    await expect
      .element(lastUpdated.getPreset(name))
      .toHaveAttribute('aria-pressed', 'false');
  }
});

it("removes the Last Updated range with its pill's ✕, keeping Applied On, from page 1", async () => {
  const { screen, requests } = await renderList(
    '/?applied=last-7-days&updated=over-1-week&page=2',
  );
  await expect
    .element(getAppliedFilters(screen))
    .toMatchTextContent('Applied On:Last 7 daysLast Updated:Over a week ago');
  await expect
    .element(screen.getByRole('button', { name: 'More filters, 2 set' }))
    .toBeVisible();

  await getAppliedFilters(screen)
    .getByRole('button', { name: 'Remove Over a week ago' })
    .click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?applied=last-7-days');
  expect(requests[1]?.has('updatedAtBefore')).toBe(false);
  expect(requests[1]?.has('appliedOnFrom')).toBe(true);
  await expect
    .element(screen.getByRole('button', { name: 'More filters, 1 set' }))
    .toBeVisible();
});

it('empties both ranges with Clear', async () => {
  const { screen } = await renderList(
    '/?applied=last-7-days&updated=over-1-week',
  );
  const { modal, appliedOn, lastUpdated } = await openFilters(screen);

  await expect
    .element(appliedOn.getPreset('Last 7 days'))
    .toHaveAttribute('aria-pressed', 'true');
  await expect
    .element(lastUpdated.getPreset('Over a week ago'))
    .toHaveAttribute('aria-pressed', 'true');

  await modal.getByRole('button', { name: 'Clear' }).click();

  await expect
    .element(appliedOn.getPreset('Last 7 days'))
    .toHaveAttribute('aria-pressed', 'false');
  await expect
    .element(lastUpdated.getPreset('Over a week ago'))
    .toHaveAttribute('aria-pressed', 'false');
});

it('clears the Last Updated range along with the other filters', async () => {
  const { screen, requests } = await renderList(
    '/?status=offer&updated=over-1-week',
  );
  expect(requests[0]?.has('updatedAtBefore')).toBe(true);

  await getAppliedFilters(screen)
    .getByRole('button', { name: 'Clear filters' })
    .click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/');
  expect(requests[1]?.has('updatedAtBefore')).toBe(false);
});

it('shows the Last Updated presets on one line in a wide window', async () => {
  await setViewport({ width: 1280 });
  const { screen } = await renderList('/');
  await document.fonts.ready;
  const { lastUpdated } = await openFilters(screen);

  // The labels are chosen once the modal has been laid out.
  await waitTwoFrames();
  const boxes = getPresetBoxes({
    range: lastUpdated,
    names: LAST_UPDATED_PRESETS,
  });

  expect(countRows(boxes)).toBe(1);
  expect(isShortened(boxes)).toBe(false);
});

// At 414px only the Last Updated labels are too long for one line.
it.each([320, 350, 414])(
  'shows the presets of both ranges on one line in a %ipx wide window, equally wide and named in full',
  async (width) => {
    await setViewport({ width });
    const { screen } = await renderList('/');
    await document.fonts.ready;
    const { appliedOn, lastUpdated } = await openFilters(screen);

    for (const presets of [
      { range: appliedOn, names: APPLIED_ON_PRESETS },
      { range: lastUpdated, names: LAST_UPDATED_PRESETS },
    ]) {
      await expect.poll(() => countRows(getPresetBoxes(presets))).toBe(1);
      await expect.poll(() => isShortened(getPresetBoxes(presets))).toBe(true);
    }
  },
);

it("shows a preset's full name on its pill in a phone-width window", async () => {
  await setViewport({ width: 350, height: 740 });
  const { screen } = await renderList('/');
  const { modal, appliedOn } = await openFilters(screen);
  await appliedOn.getPreset('Last 7 days').click();

  await apply(modal);

  await expect
    .element(getAppliedFilters(screen))
    .toMatchTextContent('Applied On:Last 7 days');
});

it('keeps Apply in view on a phone when the modal opens and once its fields are scrolled', async () => {
  await setViewport({ width: 350, height: 740 });
  const { screen } = await renderList('/');
  const { modal, appliedOn, importantNote } = await openFilters(screen);
  const applyButton = modal.getByRole('button', { name: 'Apply' });
  await expect.element(applyButton).toBeInViewport({ ratio: 1 });
  await expect.element(importantNote).not.toBeInViewport();

  importantNote.element().scrollIntoView();

  await expect.element(importantNote).toBeInViewport({ ratio: 1 });
  await expect.element(appliedOn.getPreset('Last 7 days')).not.toBeInViewport();
  await expect.element(applyButton).toBeInViewport({ ratio: 1 });
});

it('never hides the field reached with Tab, or by a refused Apply, behind the buttons', async () => {
  await setViewport({ width: 350, height: 450 });
  const { screen } = await renderList('/');
  const { modal, appliedOn, lastUpdated, salary, importantNote } =
    await openFilters(screen);
  await expect.element(appliedOn.getPreset('Last 7 days')).toHaveFocus();

  for (const field of [
    ...APPLIED_ON_PRESETS.slice(1).map(appliedOn.getPreset),
    appliedOn.from,
    appliedOn.to,
    ...LAST_UPDATED_PRESETS.map(lastUpdated.getPreset),
    lastUpdated.from,
    lastUpdated.to,
    salary.min,
    salary.max,
    importantNote,
  ]) {
    await userEvent.tab();
    await expect.element(field).toHaveFocus();
    expect(isUncovered(field.element())).toBe(true);
  }

  await salary.min.fill('80000');
  await salary.max.fill('60000');
  appliedOn.from.element().scrollIntoView();
  await expect.element(salary.max).not.toBeInViewport();

  await apply(modal);

  await expect.element(salary.max).toHaveFocus();
  expect(isUncovered(salary.max.element())).toBe(true);
});

it('opens the calendar over the buttons', async () => {
  await setViewport({ width: 350, height: 450 });
  const { screen } = await renderList('/');
  const { modal, lastUpdated } = await openFilters(screen);
  await lastUpdated.to.click();
  const calendar = modal.getByRole('dialog', { name: 'Choose Date and Time' });
  await expect.element(calendar).toBeVisible();
  const applyButton = modal.getByRole('button', { name: 'Apply' }).element();

  await expect
    .poll(() =>
      isDrawnOver({ popup: calendar.element(), covered: applyButton }),
    )
    .toBe(true);
});

it('shows how to type a date in an empty date field', async () => {
  const { screen } = await renderList('/');

  const { appliedOn } = await openFilters(screen);

  await expect
    .element(appliedOn.from)
    .toHaveAttribute('placeholder', '2 Dec 2026, 09:30');
});

it('offers a salary range after the date ranges, saying that it leaves out those without one', async () => {
  const { screen } = await renderList('/');

  const { modal, salary } = await openFilters(screen);

  await expect
    .element(modal.getByRole('group').nth(2))
    .toHaveAccessibleName('Salary');
  await expect
    .element(salary.group)
    .toHaveAccessibleDescription(
      'Job applications without a salary are left out once either is set.',
    );
  await expect.element(salary.min).toHaveValue('');
  await expect.element(salary.max).toHaveValue('');
});

it('filters by a salary range from page 1 on Apply, and closes the modal', async () => {
  const { screen, requests } = await renderList('/?status=interview&page=2');
  const { modal, salary } = await openFilters(screen);
  await salary.min.fill('60000');
  await salary.max.fill('80000');

  await apply(modal);

  await expect.element(modal).not.toBeInTheDocument();
  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe(
    SALARY_RANGE_URL.replace('?', '?status=interview&'),
  );
  expect(getSentSalaries(requests[1])).toEqual({
    salaryMin: '60000',
    salaryMax: '80000',
  });
  expect(requests[1]?.get('page')).toBe('0');
  await expect
    .element(getAppliedFilters(screen))
    .toMatchTextContent(`Status:InterviewSalary:${SALARY_RANGE_TEXT}`);
});

it('filters by a salary range pasted as the app shows it, with plain numbers in the URL and the request', async () => {
  const { screen, requests } = await renderList('/');
  const { modal, salary } = await openFilters(screen);
  await pasteOver({
    field: salary.min,
    text: `55${NO_BREAK_SPACE}000`,
  });
  await pasteOver({ field: salary.max, text: `€80${NO_BREAK_SPACE}000` });

  await apply(modal);

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe(
    '/?salaryMin=55000&salaryMax=80000',
  );
  expect(getSentSalaries(requests[1])).toEqual({
    salaryMin: '55000',
    salaryMax: '80000',
  });
  await expect
    .element(getAppliedFilters(screen))
    .toMatchTextContent('Salary:€55 000 – €80 000');
});

it.each([
  {
    name: 'a minimum of 0',
    end: 'min',
    sent: { salaryMin: '0' },
    href: '/?salaryMin=0',
    pill: 'Salary:at least €0',
  },
  {
    name: 'a maximum',
    end: 'max',
    sent: { salaryMax: '0' },
    href: '/?salaryMax=0',
    pill: 'Salary:at most €0',
  },
] as const)(
  'sends only $name when the other end is empty, on Enter in the field',
  async ({ end, sent, href, pill }) => {
    const { screen, requests } = await renderList('/');
    const { salary } = await openFilters(screen);
    await salary[end].fill('0');

    await userEvent.keyboard('{Enter}');

    await expect.poll(() => requests).toHaveLength(2);
    expect(getSentSalaries(requests[1])).toEqual(sent);
    expect(screen.router.state.location.href).toBe(href);
    await expect.element(getAppliedFilters(screen)).toMatchTextContent(pill);
  },
);

it('keeps the modal open with an error for a minimum above the maximum, until either is changed', async () => {
  const { screen, requests } = await renderList('/');
  const { modal, salary } = await openFilters(screen);
  await salary.max.fill('60000');
  await salary.min.fill('80000');

  await apply(modal);

  await expect
    .element(salary.max)
    .toHaveAccessibleDescription('Must be at least the minimum.');
  await expect.element(salary.max).toHaveFocus();
  await expectStaysOpen(modal);
  expect(screen.router.state.location.href).toBe('/');
  expect(requests).toHaveLength(1);

  await salary.min.fill('60000');

  await expect.element(salary.max).not.toHaveAttribute('aria-invalid');

  await salary.max.fill('59999');

  await expect
    .element(salary.max)
    .toHaveAccessibleDescription('Must be at least the minimum.');

  await salary.max.fill('60000');

  await expect.element(salary.max).not.toHaveAttribute('aria-invalid');
});

it('moves focus to the date range when both it and the salary range are invalid', async () => {
  const { screen } = await renderList('/');
  const { modal, appliedOn, salary } = await openFilters(screen);
  await appliedOn.from.fill('2 Dec 2026, 09:00');
  await appliedOn.to.fill(DATE_TEXT);
  await salary.min.fill('80000');
  await salary.max.fill('60000');

  await apply(modal);

  await expect.element(salary.max).toHaveAttribute('aria-invalid', 'true');
  await expect.element(appliedOn.to).toHaveFocus();
});

it('opens a salary range from a link: the request, the pill, the count and the modal hold it', async () => {
  const { screen, requests } = await renderList(SALARY_RANGE_URL);

  expect(requests).toHaveLength(1);
  expect(getSentSalaries(requests[0])).toEqual({
    salaryMin: '60000',
    salaryMax: '80000',
  });
  expect(screen.router.state.location.href).toBe(SALARY_RANGE_URL);
  await expect
    .element(getAppliedFilters(screen))
    .toMatchTextContent(`Salary:${SALARY_RANGE_TEXT}`);
  await expect
    .element(screen.getByRole('button', { name: 'More filters, 1 set' }))
    .toBeVisible();

  const { salary } = await openFilters(screen);

  await expect.element(salary.min).toHaveValue('60000');
  await expect.element(salary.max).toHaveValue('80000');
});

it("removes the salary range with its pill's ✕, keeping the other filters, from page 1", async () => {
  const { screen, requests } = await renderList(
    '/?updated=over-1-week&salaryMin=60000&salaryMax=80000&page=2',
  );
  await expect
    .element(getAppliedFilters(screen))
    .toMatchTextContent(
      `Last Updated:Over a week agoSalary:${SALARY_RANGE_TEXT}`,
    );

  await getAppliedFilters(screen)
    .getByRole('button', { name: `Remove ${SALARY_RANGE_TEXT}` })
    .click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?updated=over-1-week');
  expect(getSentSalaries(requests[1])).toEqual({});
});

it('empties the salary range and its error with Clear', async () => {
  const { screen } = await renderList(SALARY_RANGE_URL);
  const { modal, salary } = await openFilters(screen);
  await salary.min.fill('80001');
  await apply(modal);
  await expect.element(salary.max).toHaveAttribute('aria-invalid', 'true');

  await modal.getByRole('button', { name: 'Clear' }).click();

  await expect.element(salary.min).toHaveValue('');
  await expect.element(salary.max).toHaveValue('');
  await expect.element(salary.max).not.toHaveAttribute('aria-invalid');
});

it('filters by an important Note from page 1 on Apply, and closes the modal', async () => {
  const { screen, requests } = await renderList('/?status=interview&page=2');
  expect(requests[0]?.has('hasImportantNote')).toBe(false);
  const { modal, importantNote } = await openFilters(screen);
  await expect.element(importantNote).not.toBeChecked();
  await importantNote.click();

  await apply(modal);

  await expect.element(modal).not.toBeInTheDocument();
  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe(
    '/?status=interview&important=true',
  );
  expect(requests[1]?.get('hasImportantNote')).toBe('true');
  expect(requests[1]?.get('page')).toBe('0');
});

it('opens the important Note filter from a link: the request, the pill, the count and the modal hold it', async () => {
  const { screen, requests } = await renderList('/?salaryMin=0&important=true');

  expect(requests).toHaveLength(1);
  expect(requests[0]?.get('hasImportantNote')).toBe('true');
  expect(screen.router.state.location.href).toBe(
    '/?salaryMin=0&important=true',
  );
  // Its pill stands alone, with no group name before it.
  await expect
    .element(getAppliedFilters(screen).getByRole('list').first())
    .toMatchTextContent(/^Salary:at least €0Has an important note$/);
  await expect
    .element(screen.getByRole('button', { name: 'More filters, 2 set' }))
    .toBeVisible();

  const { importantNote } = await openFilters(screen);

  await expect.element(importantNote).toBeChecked();
});

it("removes the important Note filter with its pill's ✕, keeping the other filters, from page 1", async () => {
  const { screen, requests } = await renderList(
    '/?salaryMin=0&important=true&page=2',
  );

  await getAppliedFilters(screen)
    .getByRole('button', { name: 'Remove Has an important note' })
    .click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/?salaryMin=0');
  expect(requests[1]?.has('hasImportantNote')).toBe(false);
  await expect
    .element(getAppliedFilters(screen).getByRole('listitem').last())
    .toMatchTextContent('at least €0');
  await expect
    .element(screen.getByRole('button', { name: 'Remove at least €0' }))
    .toHaveFocus();
});

it('unticks the important Note filter with Clear, until Apply takes it off', async () => {
  const { screen, requests } = await renderList('/?important=true');
  const { modal, importantNote } = await openFilters(screen);
  await expect.element(importantNote).toBeChecked();

  await modal.getByRole('button', { name: 'Clear' }).click();

  await expect.element(importantNote).not.toBeChecked();
  expect(screen.router.state.location.href).toBe('/?important=true');

  await apply(modal);

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/');
});

it('clears the important Note filter along with the other filters', async () => {
  const { screen, requests } = await renderList(
    '/?status=offer&important=true',
  );

  await getAppliedFilters(screen)
    .getByRole('button', { name: 'Clear filters' })
    .click();

  await expect.poll(() => requests).toHaveLength(2);
  expect(screen.router.state.location.href).toBe('/');
  expect(requests[1]?.has('hasImportantNote')).toBe(false);
});

it('reads "01.12.2026" as 1 December, not 12 January', async () => {
  const { screen, requests } = await renderList('/');
  const { modal, appliedOn } = await openFilters(screen);
  await appliedOn.from.fill('01.12.2026');
  await appliedOn.to.fill('1/12/26 09:00');

  await apply(modal);

  await expect.poll(() => requests).toHaveLength(2);
  // Midnight and 09:00 in Sofia, UTC+2; the end is sent as the minute after.
  expect(getSentBounds(requests[1])).toEqual({
    appliedOnFrom: '2026-11-30T22:00:00.000Z',
    appliedOnBefore: '2026-12-01T07:01:00.000Z',
  });
  await expect
    .element(getAppliedFilters(screen))
    .toMatchTextContent('Applied On:1 Dec 2026, 00:00 – 1 Dec 2026, 09:00');
});

it.each([
  { end: 'from', way: 'typed', enter: typeOver },
  { end: 'from', way: 'pasted', enter: pasteOver },
  { end: 'to', way: 'typed', enter: typeOver },
] as const)(
  'shows an error for text that is no date $way over "$end", which Apply refuses with the focus on that end, until Clear empties it',
  async ({ end, enter }) => {
    const { screen, requests } = await renderList(APPLIED_RANGE_URL);
    const { modal, appliedOn } = await openFilters(screen);
    const otherEnd = appliedOn[end === 'from' ? 'to' : 'from'];
    await enter({
      field: appliedOn[end],
      text: 'yesterday',
    });
    await expect.element(appliedOn[end]).not.toHaveAttribute('aria-invalid');
    // Closes the calendar, which can lie over the buttons.
    await userEvent.tab();

    await apply(modal);

    await expect
      .element(appliedOn[end])
      .toHaveAccessibleDescription(UNREADABLE_DATE);
    await expect.element(appliedOn[end]).toHaveFocus();
    await expect.element(appliedOn[end]).toHaveValue('yesterday');
    await expect.element(otherEnd).not.toHaveAttribute('aria-invalid');
    await expectStaysOpen(modal);
    expect(screen.router.state.location.href).toBe(APPLIED_RANGE_URL);
    expect(requests).toHaveLength(1);

    await modal.getByRole('button', { name: 'Clear' }).click();

    await expect.element(appliedOn[end]).toHaveValue('');
    await expect.element(appliedOn[end]).not.toHaveAttribute('aria-invalid');
  },
);

it('shows an error for text that is no date on leaving the end, until the end is emptied', async () => {
  const { screen, requests } = await renderList(APPLIED_RANGE_URL);
  const { modal, appliedOn } = await openFilters(screen);
  await appliedOn.from.fill('31 Feb 2026');

  await appliedOn.to.click();

  await expect
    .element(appliedOn.from)
    .toHaveAccessibleDescription(UNREADABLE_DATE);
  await expect.element(appliedOn.to).not.toHaveAttribute('aria-invalid');

  await appliedOn.from.fill('');

  await expect.element(appliedOn.from).not.toHaveAttribute('aria-invalid');

  await apply(modal);

  await expect.poll(() => requests).toHaveLength(2);
  expect(getSentBounds(requests[1])).toEqual({ appliedOnBefore: SENT_BEFORE });
});

it('removes text that is no date, and its error, when a preset is pressed', async () => {
  const { screen } = await renderList('/');
  const { appliedOn } = await openFilters(screen);
  await appliedOn.from.fill('yesterday');
  await userEvent.tab();
  await expect.element(appliedOn.from).toHaveAttribute('aria-invalid', 'true');

  await appliedOn.getPreset('Last 7 days').click();

  await expect.element(appliedOn.from).toHaveValue('');
  await expect.element(appliedOn.from).not.toHaveAttribute('aria-invalid');
  await expect
    .element(appliedOn.getPreset('Last 7 days'))
    .toHaveAttribute('aria-pressed', 'true');
});

it('shows the error of text that is no date on Enter with the calendar closed, applying nothing', async () => {
  const { screen, requests } = await renderList('/');
  const { modal, appliedOn } = await openFilters(screen);
  await appliedOn.from.fill('yesterday');

  await userEvent.keyboard('{Enter}');

  await expect
    .element(appliedOn.from)
    .toHaveAccessibleDescription(UNREADABLE_DATE);
  await expect.element(appliedOn.from).toHaveFocus();
  await expectStaysOpen(modal);
  expect(requests).toHaveLength(1);
});
