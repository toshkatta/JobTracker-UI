import { expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import {
  holdClosing,
  slowViewTransition,
  spyOnViewTransitions,
} from '@/test/animations.ts';
import { clickAtOnce } from '@/test/clickAtOnce.ts';
import { http } from '@/test/http.ts';
import { ACME, pageOf } from '@/test/jobApplications.ts';
import { answersCurrentUser, answersRefresh } from '@/test/logIn.ts';
import { expectStaysOpen } from '@/test/modals.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { typeSearchAndHold } from '@/test/typingPause.ts';
import { setViewport } from '@/test/viewport.ts';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

const PHONE_WIDTH = 375;

// Renders the list at `url`, and keeps each list request's query.
async function renderList(url: string) {
  const requests: URLSearchParams[] = [];
  const screen = await renderRoute({
    url,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      http.get('/api/job-applications', ({ request, response }) => {
        requests.push(new URL(request.url).searchParams);
        return response(200).json(pageOf({ content: [ACME] }));
      }),
    ],
  });
  await expect
    .element(screen.getByRole('heading', { name: 'Acme' }))
    .toBeVisible();
  return { screen, requests, startTransition: spyOnViewTransitions() };
}

function typeAcme(screen: Screen) {
  return typeSearchAndHold({
    box: screen.getByRole('textbox', { name: 'Search' }),
    text: 'acme',
  });
}

async function expectSearched(requests: URLSearchParams[]) {
  await expect.poll(() => requests.at(-1)?.get('q')).toBe('acme');
}

async function openModal({
  screen,
  opener,
  modalName,
}: {
  screen: Screen;
  opener: string;
  modalName: string;
}) {
  await screen.getByRole('button', { name: opener }).click();
  const modal = screen.getByRole('dialog', { name: modalName });
  await expect.element(modal).toBeVisible();
  return modal;
}

async function holdFiltersModalClosing(screen: Screen) {
  const modal = await openModal({
    screen,
    opener: 'More filters',
    modalName: 'Filters',
  });
  const closing = await holdClosing(modal);
  await modal.getByRole('button', { name: 'Cancel' }).click();
  await closing.expectClosingHeld();
  return closing;
}

const statusList = {
  name: 'Status',
  getControl: (screen: Screen) =>
    screen.getByRole('button', { name: 'Status', exact: true }),
  getOption: (screen: Screen) =>
    screen.getByRole('checkbox', { name: 'Offer' }),
  getPopup: (screen: Screen) => screen.getByRole('dialog', { name: 'Status' }),
};

const sortList = {
  name: 'Sort by',
  getControl: (screen: Screen) =>
    screen.getByRole('combobox', { name: 'Sort by' }),
  getOption: (screen: Screen) =>
    screen.getByRole('option', { name: 'Company' }),
  // What moves is the popup around the list, which has no role of its own.
  getPopup: (screen: Screen) => {
    const popup = screen.getByRole('listbox').element().parentElement;
    if (popup === null) {
      throw new Error('The "Sort by" list has no popup around it.');
    }
    return page.elementLocator(popup);
  },
};

it('animates a search with nothing on top of the list', async () => {
  const { screen, requests, startTransition } = await renderList('/');

  const endTypingPause = await typeAcme(screen);

  endTypingPause();
  await expectSearched(requests);
  expect(startTransition).toHaveBeenCalledOnce();
});

it('animates the first search after a modal has finished closing', async () => {
  const { screen, requests, startTransition } = await renderList('/');
  const closing = await holdFiltersModalClosing(screen);
  closing.finishClosing();
  await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();

  const endTypingPause = await typeAcme(screen);

  endTypingPause();
  await expectSearched(requests);
  expect(startTransition).toHaveBeenCalledOnce();
});

it.each([
  { opener: 'More filters', modalName: 'Filters' },
  { opener: 'New job application', modalName: 'New job application' },
])(
  'searches without animating the list over the "$modalName" modal while it closes',
  async ({ opener, modalName }) => {
    const { screen, requests, startTransition } = await renderList('/');
    const endTypingPause = await typeAcme(screen);

    const modal = await openModal({ screen, opener, modalName });
    const { expectClosingHeld, finishClosing } = await holdClosing(modal);
    await modal.getByRole('button', { name: 'Cancel' }).click();
    await expectClosingHeld();

    endTypingPause();
    await expectSearched(requests);
    expect(startTransition).not.toHaveBeenCalled();
    finishClosing();
  },
);

it('searches without closing the menu just opened, or animating the list over it', async () => {
  await setViewport({ width: PHONE_WIDTH });
  const { screen, requests, startTransition } = await renderList('/');
  const endTypingPause = await typeAcme(screen);

  const menu = await openModal({
    screen,
    opener: 'Open menu',
    modalName: 'Menu',
  });

  endTypingPause();
  await expectSearched(requests);
  expect(startTransition).not.toHaveBeenCalled();
  await expectStaysOpen(menu);
});

it('searches without closing the Status list just opened, unticking it or animating the cards over it', async () => {
  const { screen, requests, startTransition } = await renderList('/');
  const { getControl, getOption, getPopup } = statusList;
  const endTypingPause = await typeAcme(screen);

  await getControl(screen).click();
  await expect.element(getOption(screen)).toBeVisible();
  await getOption(screen).click();

  endTypingPause();
  await expectSearched(requests);
  expect(startTransition).not.toHaveBeenCalled();
  await expectStaysOpen(getPopup(screen));
  await expect.element(getOption(screen)).toBeChecked();
});

it('searches without closing the "Sort by" list just opened or animating the cards over it', async () => {
  const { screen, requests, startTransition } = await renderList('/');
  const { getControl, getOption, getPopup } = sortList;
  const endTypingPause = await typeAcme(screen);

  await getControl(screen).click();
  await expect.element(getOption(screen)).toBeVisible();

  endTypingPause();
  await expectSearched(requests);
  expect(startTransition).not.toHaveBeenCalled();
  await expectStaysOpen(getPopup(screen));
});

it.each([statusList, sortList])(
  'searches without animating the cards over the $name list while it closes, and animates the next search',
  async ({ getControl, getOption, getPopup }) => {
    const { screen, requests, startTransition } = await renderList('/');
    const endTypingPause = await typeAcme(screen);

    await getControl(screen).click();
    await expect.element(getOption(screen)).toBeVisible();
    const popup = getPopup(screen);
    const { expectClosingHeld, finishClosing } = await holdClosing(popup);
    await userEvent.keyboard('{Escape}');
    await expectClosingHeld();

    endTypingPause();
    await expectSearched(requests);
    expect(startTransition).not.toHaveBeenCalled();

    finishClosing();
    await expect.element(getOption(screen)).not.toBeInTheDocument();
    await screen.getByRole('textbox', { name: 'Search' }).fill('');
    await expect.poll(() => requests.at(-1)?.has('q')).toBe(false);
    expect(startTransition).toHaveBeenCalledOnce();
  },
);

it.each(['Remove Offer', 'Clear filters'])(
  'changes the list at once on "%s", without animating it over a closing modal',
  async (action) => {
    const { screen, requests, startTransition } =
      await renderList('/?status=offer');
    const { finishClosing } = await holdFiltersModalClosing(screen);

    clickAtOnce(screen.getByRole('button', { name: action }));

    await expect.poll(() => requests).toHaveLength(2);
    expect(requests[1]?.has('status')).toBe(false);
    expect(startTransition).not.toHaveBeenCalled();
    finishClosing();
  },
);

it('ends the animation of a filter change when a modal opens, so the cards never cover it', async () => {
  const { screen } = await renderList('/?status=offer');
  clickAtOnce(screen.getByRole('button', { name: 'Remove Offer' }));
  await slowViewTransition();

  // What the animation draws covers the page, so a real click would miss.
  clickAtOnce(screen.getByRole('button', { name: 'More filters' }));

  await expect.poll(() => document.activeViewTransition).toBeNull();
  await expectStaysOpen(screen.getByRole('dialog', { name: 'Filters' }));
});
