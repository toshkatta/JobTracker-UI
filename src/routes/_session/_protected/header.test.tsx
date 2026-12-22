import { expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { waitTwoFrames } from '@/test/frames.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  answersJobApplications,
  LIST_HEADING,
  pageOf,
} from '@/test/jobApplications.ts';
import {
  answersCurrentUser,
  answersRefresh,
  CURRENT_USER,
  USER_EMAIL,
} from '@/test/logIn.ts';
import { RECRUITER_NOTE } from '@/test/notes.ts';
import { renderAcmeNotes } from '@/test/renderAcmeNotes.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { waitOutTooltipDelay } from '@/test/tooltips.ts';
import { setViewport } from '@/test/viewport.ts';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

// Too narrow for the long email.
const NARROW_WIDTH = 768;

// Room for the long email, and for the details panel beside the Notes.
const WIDE_WIDTH = 1280;

const LONG_EMAIL = `${'a'.repeat(88)}@example.com`;

const FULL_PAGE = Array.from({ length: 12 }, (_, index) => ({
  ...ACME,
  id: `0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1b${index + 10}`,
  company: `Company ${index + 1}`,
}));

const MANY_NOTES = Array.from({ length: 20 }, (_, index) => ({
  ...RECRUITER_NOTE,
  id: `0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f2b${index + 10}`,
}));

async function renderFullList({ url = '/' }: { url?: string } = {}) {
  const screen = await renderRoute({
    url,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersJobApplications(pageOf({ content: FULL_PAGE })),
    ],
  });
  await expect
    .element(screen.getByRole('link', { name: /^Company 12/ }))
    .toBeInTheDocument();
  return screen;
}

async function renderSignedInAs(email: string) {
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      http.get('/api/users/me', ({ response }) =>
        response(200).json({ ...CURRENT_USER, email }),
      ),
      answersJobApplications(pageOf({ content: [ACME] })),
    ],
  });
  await expect.element(getEmail({ screen, email })).toBeVisible();
  return screen;
}

function getEmail({ screen, email }: { screen: Screen; email: string }) {
  return screen.getByRole('banner').getByText(email, { exact: true });
}

// The tooltip is aria-hidden and outside the header, so it is found as the
// email's second copy on the page.
function getEmailCopies(email: string) {
  return page.getByText(email, { exact: true });
}

function getBounds(locator: ReturnType<Screen['getByRole']>) {
  return locator.element().getBoundingClientRect();
}

it('keeps the header in view after the page scrolls to the bottom', async () => {
  const screen = await renderFullList();

  window.scrollTo(0, document.documentElement.scrollHeight);

  await expect
    .element(screen.getByRole('link', { name: /^Company 12/ }))
    .toBeInViewport();
  expect(window.scrollY).toBeGreaterThan(0);
  await expect.element(screen.getByRole('banner')).toBeInViewport({ ratio: 1 });
});

it('covers the list controls that scroll under the header', async () => {
  const screen = await renderFullList();
  const banner = screen.getByRole('banner');
  const sortBy = screen.getByRole('combobox', { name: 'Sort by' });

  window.scrollBy(0, getBounds(sortBy).top - getBounds(banner).top);

  const { left, top, width, height } = getBounds(sortBy);
  const shown = document.elementFromPoint(left + width / 2, top + height / 2);
  expect(banner.element().contains(shown)).toBe(true);
});

it('keeps the details panel below the header while the Notes scroll', async () => {
  await setViewport({ width: WIDE_WIDTH });
  const screen = await renderAcmeNotes({ notes: MANY_NOTES });
  const company = screen.getByRole('heading', { level: 1, name: 'Acme' });

  window.scrollTo(0, document.documentElement.scrollHeight);

  await expect.element(company).toBeInViewport({ ratio: 1 });
  expect(window.scrollY).toBeGreaterThan(0);
  expect(getBounds(company).top).toBeGreaterThan(
    getBounds(screen.getByRole('banner')).bottom,
  );
});

it('scrolls a card that takes focus out from under the header', async () => {
  const screen = await renderFullList();
  const firstCard = screen.getByRole('link', { name: /^Company 1\b/ });
  const secondCard = screen.getByRole('link', { name: /^Company 2\b/ });
  secondCard.element().focus();
  // The first card's lower half shows below the header.
  window.scrollBy(0, getBounds(firstCard).top);

  await userEvent.tab({ shift: true });

  await expect.element(firstCard).toHaveFocus();
  await expect
    .poll(() => getBounds(firstCard).top)
    .toBeGreaterThanOrEqual(getBounds(screen.getByRole('banner')).bottom);
});

it('leaves the page where it is scrolled to when a header control takes focus', async () => {
  const screen = await renderFullList();
  const newButton = screen.getByRole('button', { name: 'New job application' });
  newButton.element().focus();
  window.scrollTo(0, document.documentElement.scrollHeight);
  const { scrollY } = window;
  expect(scrollY).toBeGreaterThan(0);

  await userEvent.tab({ shift: true });

  await expect
    .element(screen.getByRole('button', { name: 'Log out' }))
    .toHaveFocus();
  await waitTwoFrames();
  expect(window.scrollY).toBe(scrollY);
});

it('leads home from the detail page through the app name', async () => {
  const screen = await renderAcmeNotes();

  await screen
    .getByRole('banner')
    .getByRole('link', { name: 'JobTracker', exact: true })
    .click();

  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});

it("leads to the list's default view through the app name when already on home", async () => {
  const screen = await renderFullList({
    url: '/?status=interview&sort=company',
  });

  await screen
    .getByRole('banner')
    .getByRole('link', { name: 'JobTracker', exact: true })
    .click();

  await expect.poll(() => screen.router.state.location.href).toBe('/');
  await expect
    .element(screen.getByRole('button', { name: 'Status', exact: true }))
    .toHaveTextContent('All statuses');
});

it('shows the email alone, and reads it as "Signed in as" to assistive technology', async () => {
  const screen = await renderSignedInAs(USER_EMAIL);
  const banner = screen.getByRole('banner');

  await expect.element(banner).toMatchAriaInlineSnapshot(`
    - banner:
      - paragraph: Signed in as ${USER_EMAIL}
  `);
  // toBeVisible passes for clipped text, so ask what a click there would hit.
  const label = banner.getByText('Signed in as', { exact: true });
  const { left, top, width, height } = getBounds(label);
  expect(
    document.elementsFromPoint(left + width / 2, top + height / 2),
  ).not.toContain(label.element());
});

it('shows a cut-off email in full in a tooltip on hover', async () => {
  await setViewport({ width: NARROW_WIDTH });
  const screen = await renderSignedInAs(LONG_EMAIL);

  await getEmail({ screen, email: LONG_EMAIL }).hover();

  await expect.element(getEmailCopies(LONG_EMAIL).nth(1)).toBeVisible();
  await expect
    .element(getEmailCopies(LONG_EMAIL).nth(1))
    .toBeInViewport({ ratio: 1 });
});

it('shows no tooltip for an email that fits', async () => {
  await setViewport({ width: NARROW_WIDTH });
  const screen = await renderSignedInAs(USER_EMAIL);

  await getEmail({ screen, email: USER_EMAIL }).hover();
  await waitOutTooltipDelay();

  expect(getEmailCopies(USER_EMAIL).all()).toHaveLength(1);
});

it('checks again whether the email is cut off when the window changes width', async () => {
  await setViewport({ width: WIDE_WIDTH });
  const screen = await renderSignedInAs(LONG_EMAIL);
  const email = getEmail({ screen, email: LONG_EMAIL });
  await email.hover();
  await waitOutTooltipDelay();
  expect(getEmailCopies(LONG_EMAIL).all()).toHaveLength(1);
  await email.unhover();

  await setViewport({ width: NARROW_WIDTH });
  await email.hover();

  await expect.element(getEmailCopies(LONG_EMAIL).nth(1)).toBeVisible();
  await email.unhover();
  await expect.poll(() => getEmailCopies(LONG_EMAIL).all()).toHaveLength(1);

  await setViewport({ width: WIDE_WIDTH });
  await email.hover();
  await waitOutTooltipDelay();

  expect(getEmailCopies(LONG_EMAIL).all()).toHaveLength(1);
});
