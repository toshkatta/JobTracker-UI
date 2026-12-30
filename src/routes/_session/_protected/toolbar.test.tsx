import { expect, it, onTestFinished } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';

import {
  ACME,
  answersJobApplications,
  pageOf,
} from '@/test/jobApplications.ts';
import { answersCurrentUser, answersRefresh } from '@/test/logIn.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { setBrowserTextSize } from '@/test/textSize.ts';
import { setViewport } from '@/test/viewport.ts';

const WIDE_WIDTH = 1280;
const PHONE_WIDTH = 350;
const NARROW_PHONE_WIDTH = 320;

const FOUR_MORE_FILTERS =
  'applied=last-30-days&updated=over-1-week&salaryMin=1000&important=true';

async function renderToolbar({
  width,
  query = '',
}: {
  width: number;
  query?: string;
}) {
  await setViewport({ width });
  const screen = await renderRoute({
    url: `/${query}`,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersJobApplications(pageOf({ content: [ACME] })),
    ],
  });
  await expect
    .element(screen.getByRole('heading', { name: 'Acme' }))
    .toBeVisible();
  await document.fonts.ready;
  return {
    screen,
    search: screen.getByRole('textbox', { name: 'Search' }),
    status: screen.getByRole('button', { name: 'Status', exact: true }),
    moreFilters: screen.getByRole('button', { name: /^More filters/ }),
    sortBy: screen.getByRole('combobox', { name: 'Sort by' }),
    direction: screen.getByRole('button', { name: 'Sort ascending' }),
    clearFilters: screen
      .getByRole('region', { name: 'Applied filters' })
      .getByRole('button', { name: 'Clear filters' }),
  };
}

function getBox(locator: Locator) {
  return locator.element().getBoundingClientRect();
}

function getIconBox(button: Locator) {
  const icon = button.element().querySelector('svg');
  return icon?.getBoundingClientRect() ?? expect.fail('no icon');
}

function getCutOffTexts(control: Locator) {
  return [...control.element().querySelectorAll('*')]
    .filter((part) => part.scrollWidth > part.clientWidth)
    .map((part) => part.textContent);
}

// As a User who has made the browser's text larger.
function setTextSize(size: string) {
  document.documentElement.style.fontSize = size;
  onTestFinished(() => {
    document.documentElement.style.fontSize = '';
  });
}

function expectNoSidewaysScroll() {
  const { scrollWidth, clientWidth } = document.documentElement;
  expect(scrollWidth).toBe(clientWidth);
}

it.each([WIDE_WIDTH, PHONE_WIDTH])(
  'goes with Tab from Search through the filters to "Sort by" and its direction, %ipx wide',
  async (width) => {
    const { search, status, moreFilters, sortBy, direction } =
      await renderToolbar({ width });

    await search.click();
    for (const control of [status, moreFilters, sortBy, direction]) {
      await userEvent.tab();
      await expect.element(control).toHaveFocus();
    }
  },
);

it('shows the controls in one line, equally tall, in the order Tab takes', async () => {
  const { search, status, moreFilters, sortBy, direction } =
    await renderToolbar({ width: WIDE_WIDTH });
  const boxes = [search, status, moreFilters, sortBy, direction].map(getBox);
  const [first] = boxes;

  expect(boxes.map(({ top }) => top)).toEqual(boxes.map(() => first?.top));
  expect(boxes.map(({ height }) => height)).toEqual(
    boxes.map(() => first?.height),
  );
  const lefts = boxes.map(({ left }) => left);
  expect(lefts).toEqual(lefts.toSorted((a, b) => a - b));
});

it.each([PHONE_WIDTH, NARROW_PHONE_WIDTH])(
  'gives Search a row, Status and "More filters" the next, and "Sort by" and its direction the last, %ipx wide',
  async (width) => {
    const { screen, search, status, moreFilters, sortBy, direction } =
      await renderToolbar({
        width,
        query: `?status=interview,offer&${FOUR_MORE_FILTERS}&sort=updatedAt&direction=desc`,
      });
    const searchBox = getBox(search);
    const statusBox = getBox(status);
    const moreFiltersBox = getBox(moreFilters);
    const sortByBox = getBox(sortBy);
    const directionBox = getBox(direction);
    const list = getBox(screen.getByRole('list', { name: 'Job applications' }));

    expect(searchBox.left).toBe(list.left);
    expect(searchBox.right).toBe(list.right);

    expect(statusBox.top).toBeGreaterThan(searchBox.bottom);
    expect(statusBox.left).toBe(list.left);
    expect(moreFiltersBox.top).toBe(statusBox.top);
    expect(moreFiltersBox.height).toBe(statusBox.height);
    expect(moreFiltersBox.right).toBeCloseTo(list.right);

    expect(sortByBox.top).toBeGreaterThan(statusBox.bottom);
    expect(sortByBox.left).toBe(list.left);
    expect(directionBox.top).toBe(sortByBox.top);
    expect(directionBox.height).toBe(sortByBox.height);
    expect(directionBox.right).toBeCloseTo(list.right);

    await expect.element(status).toHaveTextContent('2 statuses');
    await expect
      .element(moreFilters.getByText('More filters · 4'))
      .toBeVisible();
    await expect.element(sortBy).toHaveTextContent('Last Updated');
    expect(getCutOffTexts(status)).toEqual([]);
    expect(getCutOffTexts(sortBy)).toEqual([]);
    expectNoSidewaysScroll();
  },
);

it('fits "All statuses" beside "More filters · 4" in a 320px window', async () => {
  const { status, moreFilters } = await renderToolbar({
    width: NARROW_PHONE_WIDTH,
    query: `?${FOUR_MORE_FILTERS}`,
  });

  await expect.element(status).toHaveTextContent('All statuses');
  await expect.element(moreFilters.getByText('More filters · 4')).toBeVisible();
  expect(getCutOffTexts(status)).toEqual([]);
  expect(getBox(moreFilters).top).toBe(getBox(status).top);
});

it('keeps "Sort by" in place when "More filters" loses its count', async () => {
  const { moreFilters, sortBy, clearFilters } = await renderToolbar({
    width: WIDE_WIDTH,
    query: `?${FOUR_MORE_FILTERS}`,
  });
  const { left } = getBox(sortBy);

  await clearFilters.click();
  await expect.element(moreFilters).toHaveAccessibleName('More filters');
  expect(getBox(sortBy).left).toBe(left);
});

it.each(['100%', '125%'])(
  'keeps the open Status list and its buttons inside a 320px window, with the text at %s',
  async (textSize) => {
    setTextSize(textSize);
    const { screen, status } = await renderToolbar({
      width: NARROW_PHONE_WIDTH,
    });

    await status.click();

    const list = screen.getByRole('dialog', { name: 'Status' });
    for (const name of ['Clear', 'Cancel', 'Apply']) {
      await expect
        .element(list.getByRole('button', { name }))
        .toBeInViewport({ ratio: 1 });
    }
    expect(getBox(list).left).toBeGreaterThanOrEqual(0);
    expect(getBox(list).right).toBeLessThanOrEqual(NARROW_PHONE_WIDTH);
    expectNoSidewaysScroll();
  },
);

it('starts the icon of a "Clear filters" on a line of its own where the line above starts', async () => {
  const { screen, clearFilters } = await renderToolbar({
    width: PHONE_WIDTH,
    query: '?status=interview,offer',
  });
  const groupName = getBox(screen.getByText('Status:', { exact: true }));
  const lastPill = getBox(screen.getByRole('button', { name: 'Remove Offer' }));

  expect(getBox(clearFilters).top).toBeGreaterThan(lastPill.bottom);
  expect(getIconBox(clearFilters).left).toBe(groupName.left);
});

it('keeps "Clear filters" beside the pills where it fits', async () => {
  const { screen, clearFilters } = await renderToolbar({
    width: PHONE_WIDTH,
    query: '?status=offer',
  });
  const lastPill = getBox(
    screen
      .getByRole('region', { name: 'Applied filters' })
      .getByRole('listitem')
      .last(),
  );

  expect(getBox(clearFilters).left).toBeGreaterThan(lastPill.right);
  expect(getBox(clearFilters).top).toBeLessThan(lastPill.bottom);
});

it.each([16, 24])(
  'keeps a pill with both ends of a date range inside a 320px window, with %i pixel text',
  async (textSize) => {
    await setBrowserTextSize(textSize);
    const { screen } = await renderToolbar({
      width: NARROW_PHONE_WIDTH,
      query: '?appliedFrom=2026-11-01T08:00Z&appliedTo=2026-12-10T15:00Z',
    });
    const line = screen.getByRole('region', { name: 'Applied filters' });
    const list = getBox(screen.getByRole('list', { name: 'Job applications' }));
    const remove = getBox(line.getByRole('button', { name: /^Remove 1 Nov/ }));

    expectNoSidewaysScroll();
    expect(list.right).toBeCloseTo(NARROW_PHONE_WIDTH - list.left);
    expect(remove.right).toBeLessThan(list.right);
    // Not squeezed by the text.
    expect(remove.width).toBeCloseTo(remove.height);
  },
);
