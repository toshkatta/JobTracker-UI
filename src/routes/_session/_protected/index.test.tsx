import { expect, it } from 'vitest';

import type { components } from '@/shared/api/schema.d.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  answersCurrentUser,
  answersRefresh,
  problemHeaders,
} from '@/test/logIn.ts';
import { renderRoute } from '@/test/renderRoute.tsx';

type JobApplication = components['schemas']['JobApplicationResponse'];

const PAGE_SIZE = 12;

// Midday UTC falls on the same day in every time zone the tests run in.
const ACME = {
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a01',
  company: 'Acme',
  position: 'Backend Developer',
  status: 'INTERVIEW',
  salary: 55000,
  appliedOn: '2026-12-02T12:00:00Z',
  createdAt: '2026-12-02T12:05:00Z',
  updatedAt: '2026-12-09T12:30:00.123456Z',
} satisfies JobApplication;

const GLOBEX = {
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a02',
  company: 'Globex',
  position: 'Platform Engineer',
  status: 'APPLIED',
  salary: null,
  appliedOn: '2026-11-20T12:00:00Z',
  createdAt: '2026-11-20T12:00:00Z',
  updatedAt: '2026-11-20T12:00:00Z',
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
} satisfies JobApplication;

const SERVER_ERROR = {
  title: 'Internal Server Error',
  status: 500,
  detail: 'An unexpected error occurred',
} satisfies components['schemas']['InternalServerErrorProblem'];

function pageOf({
  content,
  totalElements = content.length,
}: {
  content: JobApplication[];
  totalElements?: number;
}) {
  return {
    content,
    page: {
      size: PAGE_SIZE,
      number: 0,
      totalElements,
      totalPages: Math.ceil(totalElements / PAGE_SIZE),
    },
  };
}

function answersJobApplications(page: ReturnType<typeof pageOf>) {
  return http.get('/api/job-applications', ({ response }) =>
    response(200).json(page),
  );
}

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

it('shows each Job Application as a card, in the order the API sends them, with the total', async () => {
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
  await expect.element(acme).toMatchTextContent('Last updated9 Dec 2026');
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
    .toMatchTextContent('Salarynot setLast updated');
  await expect.element(cards.nth(1)).toMatchTextContent('Salary€0Last updated');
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
