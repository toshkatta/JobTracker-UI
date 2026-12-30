import { expect, it } from 'vitest';
import type { Locator } from 'vitest/browser';

import type { components } from '@/shared/api/schema.d.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  answersJobApplications,
  GLOBEX,
  INITECH,
  pageOf,
} from '@/test/jobApplications.ts';
import { answersCurrentUser, answersRefresh } from '@/test/logIn.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { setBrowserTextSize } from '@/test/textSize.ts';
import { setViewport } from '@/test/viewport.ts';

type JobApplication = components['schemas']['JobApplicationResponse'];

const THREE_COLUMNS_WIDTH = 1280;
const PHONE_WIDTH = 350;
const NARROW_PHONE_WIDTH = 320;

const DETAIL_LABELS = ['Applied On', 'Salary', 'Last Updated'];

async function renderCards({
  width,
  jobApplications,
}: {
  width: number;
  jobApplications: JobApplication[];
}) {
  await setViewport({ width });
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersJobApplications(pageOf({ content: jobApplications })),
    ],
  });
  const cards = screen
    .getByRole('list', { name: 'Job applications' })
    .getByRole('listitem');
  await expect.element(cards.first().getByRole('heading')).toBeVisible();
  await document.fonts.ready;
  return cards;
}

function getHeight(locator: Locator) {
  return locator.element().getBoundingClientRect().height;
}

function getDetailTops(card: Locator) {
  return DETAIL_LABELS.map(
    (label) =>
      card.getByText(label, { exact: true }).element().getBoundingClientRect()
        .top,
  );
}

// The badge and the last value both end at the card's right padding, so a card
// that got wider moves them.
function getRightEdges(card: Locator) {
  return ['Withdrawn', '9 Dec 2026'].map(
    (text) =>
      card.getByText(text, { exact: true }).element().getBoundingClientRect()
        .right,
  );
}

// One pixel apart, so the flag comes to every place a line can break.
const HEADING_WIDTHS = Array.from({ length: 160 }, (_, index) => 80 + index);

function isBesideLastLetter({
  heading,
  flag,
}: {
  heading: Element;
  flag: Element;
}) {
  const letters = document.createRange();
  letters.selectNodeContents(heading);
  letters.setEndBefore(flag);
  const lastLine = [...letters.getClientRects()].at(-1);
  const { left, right, top, bottom } = flag.getBoundingClientRect();
  return (
    lastLine !== undefined &&
    top >= lastLine.top &&
    bottom <= lastLine.bottom &&
    left >= lastLine.right &&
    right <= heading.getBoundingClientRect().right
  );
}

it('shows each detail at the same height across a row, with or without a salary and when a position wraps', async () => {
  const cards = await renderCards({
    width: THREE_COLUMNS_WIDTH,
    jobApplications: [
      ACME,
      { ...GLOBEX, salary: null },
      {
        ...INITECH,
        position:
          'Senior Platform Engineer for Payments, Billing and Internal Tools',
      },
    ],
  });
  const withSalary = cards.nth(0);
  const withoutSalary = cards.nth(1);
  const withLongPosition = cards.nth(2);

  expect(getHeight(withLongPosition.getByText(/^Senior/))).toBeGreaterThan(
    getHeight(withSalary.getByText('Backend Developer')),
  );
  expect(getDetailTops(withoutSalary)).toEqual(getDetailTops(withSalary));
  expect(getDetailTops(withLongPosition)).toEqual(getDetailTops(withSalary));
});

it('shows each detail at the same height across a row when a company wraps', async () => {
  const cards = await renderCards({
    width: THREE_COLUMNS_WIDTH,
    jobApplications: [
      ACME,
      { ...GLOBEX, company: 'Globex Corporation of Greater Cypress Creek' },
    ],
  });
  const short = cards.nth(0);
  const long = cards.nth(1);

  expect(getHeight(long.getByRole('heading'))).toBeGreaterThan(
    getHeight(short.getByRole('heading')),
  );
  expect(getDetailTops(long)).toEqual(getDetailTops(short));
});

it('keeps a position that fits the card on one line, whatever the badge beside the company', async () => {
  const cards = await renderCards({
    width: PHONE_WIDTH,
    jobApplications: [
      { ...ACME, position: 'QA' },
      {
        ...GLOBEX,
        position: 'Senior Platform Engineer',
        status: 'WITHDRAWN',
      },
    ],
  });

  expect(getHeight(cards.nth(1).getByText('Senior Platform Engineer'))).toBe(
    getHeight(cards.first().getByText('QA', { exact: true })),
  );
});

it('breaks a word longer than the card, keeping the badge and the details inside it', async () => {
  const longWord = 'Wolfeschlegelsteinhausenbergerdorff'.repeat(2);
  const cards = await renderCards({
    width: PHONE_WIDTH,
    jobApplications: [
      { ...ACME, status: 'WITHDRAWN' },
      { ...GLOBEX, status: 'WITHDRAWN', company: longWord },
      { ...INITECH, status: 'WITHDRAWN', position: longWord },
    ],
  });
  const short = cards.nth(0);
  const longCompany = cards.nth(1);
  const longPosition = cards.nth(2);

  expect(getRightEdges(longCompany)).toEqual(getRightEdges(short));
  expect(getRightEdges(longPosition)).toEqual(getRightEdges(short));
});

it.for([
  { width: THREE_COLUMNS_WIDTH, textSize: 16 },
  { width: NARROW_PHONE_WIDTH, textSize: 24 },
])(
  'keeps the height of the cards when they take the place of their skeletons, $width pixels wide with $textSize pixel text',
  async ({ width, textSize }) => {
    const { answerAllowed, allowAnswer } = holdsAnswer();
    await setBrowserTextSize(textSize);
    await setViewport({ width });
    const screen = await renderRoute({
      url: '/',
      handlers: [
        answersRefresh,
        answersCurrentUser,
        http.get('/api/job-applications', async ({ response }) => {
          await answerAllowed;
          return response(200).json(
            pageOf({
              content: [ACME, GLOBEX, INITECH, ACME, GLOBEX, INITECH].map(
                (jobApplication, index) => ({
                  ...jobApplication,
                  id: `0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1b0${index}`,
                  // One line, as in the skeleton, with the larger text too.
                  position: 'Developer',
                }),
              ),
            }),
          );
        }),
      ],
    });
    const list = screen.getByRole('list', { name: 'Job applications' });
    await expect.element(list).toHaveAttribute('aria-busy', 'true');
    const skeletonsHeight = getHeight(list);

    allowAnswer();

    await expect.element(list.getByRole('heading').first()).toBeVisible();
    expect(getHeight(list)).toBe(skeletonsHeight);
  },
);

it.for([
  {
    name: 'several words',
    company: 'Globex Corporation of Greater Cypress Creek',
  },
  {
    name: 'one word longer than the card',
    company: 'Wolfeschlegelsteinhausenbergerdorff'.repeat(2),
  },
])(
  "keeps the flag beside the last letter of a company whose name is $name, at every width of the card's heading",
  async ({ company }) => {
    const cards = await renderCards({
      width: PHONE_WIDTH,
      jobApplications: [{ ...ACME, company, hasImportantNote: true }],
    });
    const heading = cards.first().getByRole('heading').element();
    const flag = cards.first().getByRole('img', {
      name: 'Has an important note',
    });

    const misplacedAt = HEADING_WIDTHS.filter((width) => {
      heading.setAttribute('style', `inline-size: ${width}px`);
      return !isBesideLastLetter({ heading, flag: flag.element() });
    });

    expect(misplacedAt).toEqual([]);
  },
);
