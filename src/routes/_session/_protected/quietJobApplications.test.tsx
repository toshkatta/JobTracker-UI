import { expect, it } from 'vitest';
import type { Locator } from 'vitest/browser';

import { fakeClock } from '@/test/fakeClock.ts';
import {
  ACME,
  answersJobApplications,
  GLOBEX,
  INITECH,
  pageOf,
} from '@/test/jobApplications.ts';
import { answersCurrentUser, answersRefresh } from '@/test/logIn.ts';
import { renderRoute } from '@/test/renderRoute.tsx';

const UPDATED_AT = '2026-12-03T09:00:00Z';
// 27 days and an hour after UPDATED_AT.
const NOW = new Date('2026-12-30T10:00:00Z');

const DAY_MS = 24 * 60 * 60 * 1000;

function getColor(locator: Locator) {
  return getComputedStyle(locator.element()).color;
}

it('shows in orange how many days ago a quiet Job Application was last updated, and the date of one that waits for no answer', async () => {
  fakeClock({ now: NOW });
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersJobApplications(
        pageOf({
          content: [
            { ...ACME, status: 'APPLIED', updatedAt: UPDATED_AT },
            { ...GLOBEX, status: 'REJECTED', updatedAt: UPDATED_AT },
            { ...INITECH, status: 'OFFER', updatedAt: UPDATED_AT },
          ],
        }),
      ),
    ],
  });
  const cards = screen
    .getByRole('list', { name: 'Job applications' })
    .getByRole('listitem');
  const applied = cards.nth(0);
  const rejected = cards.nth(1);
  const offer = cards.nth(2);

  await expect.element(applied).toMatchTextContent('Last Updated27 days ago');
  await expect.element(rejected).toMatchTextContent('Last Updated3 Dec 2026');
  await expect.element(offer).toMatchTextContent('Last Updated3 Dec 2026');
  // The Offer badge is the orange one.
  const orange = getColor(offer.getByText('Offer', { exact: true }));
  expect(getColor(applied.getByText('27 days ago'))).toBe(orange);
  expect(getColor(rejected.getByText('3 Dec 2026'))).not.toBe(orange);
});

it('works out how long ago it was each time the cards are drawn, on a page left open', async () => {
  const lastUpdated = new Date(UPDATED_AT).getTime();
  const clock = fakeClock({ now: new Date(lastUpdated + 13 * DAY_MS) });
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersJobApplications(
        pageOf({ content: [{ ...ACME, updatedAt: UPDATED_AT }] }),
      ),
    ],
  });
  const card = screen.getByRole('link', { name: /^Acme/ });
  await expect.element(card).toMatchTextContent('Last Updated3 Dec 2026');

  clock.advance(DAY_MS);
  await screen.getByRole('button', { name: 'Sort ascending' }).click();

  await expect.element(card).toMatchTextContent('Last Updated14 days ago');
});
