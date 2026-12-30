import { beforeEach, expect, it } from 'vitest';
import type { Locator } from 'vitest/browser';

import { expectFitsWindow } from '@/test/fitsWindow.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  answersJobApplications,
  pageOf,
} from '@/test/jobApplications.ts';
import { answersCurrentUser, answersRefresh } from '@/test/logIn.ts';
import { deleteRecruiterNote } from '@/test/noteChanges.ts';
import { getNoteItems, NOTE_PATH, RECRUITER_NOTE } from '@/test/notes.ts';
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
    expectFitsWindow(screen.getByRole('list', { name: 'Job applications' }));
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

  // Centred in the dashed box, so it is off-centre once it widens the box.
  expectFitsWindow(screen.getByRole('button', { name: 'New job application' }));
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

it('fits the Notes in the window beside "New note", on a touch screen', async () => {
  await emulateTouchScreen();
  const screen = await renderAcmeNotes();
  await document.fonts.ready;
  await expect
    .element(screen.getByRole('button', { name: 'New note' }))
    .toBeVisible();

  expectFitsWindow(screen.getByRole('list', { name: 'Notes' }));
});

it("shows a Note's date under its buttons, which stay in the card's corner, on a touch screen", async () => {
  await emulateTouchScreen();
  const screen = await renderAcmeNotes();
  await document.fonts.ready;
  const note = getNoteItems(screen).first();
  const caption = getBox(note.getByRole('time').first());
  const buttons = note
    .getByRole('button')
    .elements()
    .map((button) => button.getBoundingClientRect());

  expect(buttons).toHaveLength(3);
  for (const button of buttons) {
    expect(button.bottom).toBeLessThanOrEqual(caption.top);
  }
  // The last one reaches into the card's padding, as at every other size.
  const { left, right } = getBox(note);
  const lastRight = Math.max(...buttons.map((button) => button.right));
  expect(right - lastRight).toBeLessThan(caption.left - left);
});

it('keeps the line of the Notes title as tall when "New note" goes, on a touch screen', async () => {
  await emulateTouchScreen();
  const screen = await renderAcmeNotes({
    notes: [RECRUITER_NOTE],
    handlers: [http.delete(NOTE_PATH, ({ response }) => response(204).empty())],
  });
  await document.fonts.ready;
  const section = screen.getByRole('region', { name: /^Notes \(/ });
  // The title is centred on its line, on one line of text or two.
  const getTitleCentre = () => {
    const title = getBox(section.getByRole('heading', { name: /^Notes \(/ }));
    return (title.top + title.bottom) / 2 - getBox(section).top;
  };
  const centreWithButton = getTitleCentre();

  await deleteRecruiterNote(screen);

  await expect
    .element(screen.getByRole('button', { name: 'New note' }))
    .not.toBeInTheDocument();
  expect(getTitleCentre()).toBeCloseTo(centreWithButton);
});
