import { beforeEach, expect, it } from 'vitest';
import type { Locator } from 'vitest/browser';

import {
  ACME,
  answersJobApplications,
  pageOf,
} from '@/test/jobApplications.ts';
import { answersCurrentUser, answersRefresh } from '@/test/logIn.ts';
import { renderAcmeNotes } from '@/test/renderAcmeNotes.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { setBrowserTextSize } from '@/test/textSize.ts';
import { emulateTouchScreen } from '@/test/touchScreen.ts';
import { setViewport } from '@/test/viewport.ts';

const NARROW_PHONE_WIDTH = 320;
const LARGE_TEXT_SIZE = 24;

async function renderMiddlePage() {
  const screen = await renderRoute({
    url: '/?sort=updatedAt&page=2',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersJobApplications(
        pageOf({ content: [ACME], number: 1, totalElements: 30 }),
      ),
    ],
  });
  await expect
    .element(screen.getByRole('heading', { name: 'Acme' }))
    .toBeVisible();
  await document.fonts.ready;
  return screen;
}

function getBox(locator: Locator) {
  return locator.element().getBoundingClientRect();
}

function getCutOffTexts(control: Locator) {
  return [...control.element().querySelectorAll('*')]
    .filter((part) => part.scrollWidth > part.clientWidth)
    .map((part) => part.textContent);
}

function expectNoSidewaysScroll() {
  const { scrollWidth, clientWidth } = document.documentElement;
  expect(scrollWidth).toBe(clientWidth);
}

function expectBadgeUnderCompany({
  company,
  badge,
}: {
  company: Locator;
  badge: Locator;
}) {
  expect(getBox(badge).top).toBeGreaterThanOrEqual(getBox(company).bottom);
  expect(getBox(badge).left).toBeCloseTo(getBox(company).left);
}

beforeEach(async () => {
  await setBrowserTextSize(LARGE_TEXT_SIZE);
  await setViewport({ width: NARROW_PHONE_WIDTH });
});

it.for([
  { pointer: 'a mouse', prepare: () => Promise.resolve() },
  { pointer: 'a touch screen', prepare: emulateTouchScreen },
])(
  'fits the list in the window and shows "Last Updated" whole in "Sort by", with $pointer',
  async ({ prepare }) => {
    await prepare();
    const screen = await renderMiddlePage();
    const sortBy = screen.getByRole('combobox', { name: 'Sort by' });

    await expect.element(sortBy).toHaveTextContent('Last Updated');
    await expect
      .element(screen.getByText('Page 2 of 3', { exact: true }))
      .toBeVisible();
    expectNoSidewaysScroll();
    // A control that is too wide widens the list into the page's side padding
    // before the page scrolls.
    const list = getBox(screen.getByRole('list', { name: 'Job applications' }));
    expect(document.documentElement.clientWidth - list.right).toBeCloseTo(
      list.left,
    );
    expect(getCutOffTexts(sortBy)).toEqual([]);
  },
);

it('fits the page in the window when there are no Job Applications', async () => {
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersJobApplications(pageOf({ content: [] })),
    ],
  });
  await expect
    .element(
      screen.getByText("You haven't added any job applications yet.", {
        exact: true,
      }),
    )
    .toBeVisible();
  await document.fonts.ready;
  const button = getBox(
    screen.getByRole('button', { name: 'New job application' }),
  );

  expectNoSidewaysScroll();
  // A button that is too wide widens the dashed box into the page's side padding
  // before the page scrolls.
  expect(document.documentElement.clientWidth - button.right).toBeCloseTo(
    button.left,
  );
});

it('shows "Page X of Y" on a line of its own above the four buttons, which share one', async () => {
  const screen = await renderMiddlePage();
  const pages = screen.getByRole('navigation', { name: 'Pages' });
  const position = getBox(pages.getByText('Page 2 of 3', { exact: true }));
  const buttons = pages.getByRole('button').elements();
  const tops = buttons.map((button) => button.getBoundingClientRect().top);

  expect(tops).toHaveLength(4);
  expect(new Set(tops).size).toBe(1);
  expect(Math.min(...tops)).toBeGreaterThanOrEqual(position.bottom);
});

it("shows a card's badge under its company, at the start", async () => {
  const screen = await renderMiddlePage();
  const card = screen
    .getByRole('list', { name: 'Job applications' })
    .getByRole('listitem');

  expectBadgeUnderCompany({
    company: card.getByRole('heading', { name: 'Acme' }),
    badge: card.getByText('Interview', { exact: true }),
  });
});

it("shows the detail page's badge under the company, at the start", async () => {
  const screen = await renderAcmeNotes();
  await document.fonts.ready;
  // The second is the closed edit form's Status.
  const statuses = screen
    .getByRole('main')
    .getByText('Interview', { exact: true });
  await expect.element(statuses).toHaveLength(2);

  expectBadgeUnderCompany({
    company: screen.getByRole('heading', { level: 1, name: 'Acme' }),
    badge: statuses.first(),
  });
});
