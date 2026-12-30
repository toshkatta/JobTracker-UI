import { expect, it } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';

import { waitForViewTransition } from '@/test/animations.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  answersJobApplications,
  LIST_HEADING,
  pageOf,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import {
  answersCurrentUser,
  answersRefresh,
  problemHeaders,
} from '@/test/logIn.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { setViewport } from '@/test/viewport.ts';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

const EVERYTHING = pageOf({ content: [ACME], totalElements: 30 });
const NO_MATCHES = pageOf({ content: [] });

const WIDTHS = [1280, 414, 350];

function renderList({
  url,
  handler,
}: {
  url: string;
  handler: ReturnType<typeof answersJobApplications>;
}) {
  return renderRoute({
    url,
    handlers: [answersRefresh, answersCurrentUser, handler],
  });
}

function getSearchBox(screen: Screen) {
  return screen.getByRole('textbox', { name: 'Search', exact: true });
}

async function searchFor({ screen, text }: { screen: Screen; text: string }) {
  await getSearchBox(screen).fill(text);
  await userEvent.keyboard('{Enter}');
}

function getTop(locator: Locator) {
  return locator.element().getBoundingClientRect().top;
}

function getCounts(screen: Screen) {
  return screen
    .getByText(/^\d+ (matching )?job applications?$/)
    .all()
    .map((count) => count.element().textContent);
}

// The line under the title shimmers while it stands in for the count.
function isCountShimmering(screen: Screen) {
  const line = screen
    .getByRole('heading', LIST_HEADING)
    .element().nextElementSibling;
  return (line?.getAnimations({ subtree: true }) ?? []).length > 0;
}

it.each([
  { url: '/', count: 30, line: '30 job applications' },
  { url: '/', count: 1, line: '1 job application' },
  { url: '/?sort=company&page=2', count: 30, line: '30 job applications' },
  { url: '/?q=acme', count: 8, line: '8 matching job applications' },
  { url: '/?status=offer', count: 1, line: '1 matching job application' },
  { url: '/?important=true', count: 8, line: '8 matching job applications' },
])('says "$line" for $count on $url', async ({ url, count, line }) => {
  const screen = await renderList({
    url,
    handler: answersJobApplications(
      pageOf({ content: [ACME], totalElements: count }),
    ),
  });

  await expect.element(screen.getByText(line, { exact: true })).toBeVisible();
});

it('says "0 matching job applications" when nothing matches', async () => {
  const screen = await renderList({
    url: '/?q=nowhere',
    handler: answersJobApplications(NO_MATCHES),
  });

  await expect
    .element(screen.getByText('0 matching job applications', { exact: true }))
    .toBeVisible();
});

it('shows no line to a User without Job Applications', async () => {
  const screen = await renderList({
    url: '/',
    handler: answersJobApplications(NO_MATCHES),
  });

  await expect
    .element(screen.getByText(/^You haven't added any job applications yet/))
    .toBeVisible();
  expect(getCounts(screen)).toEqual([]);
  expect(
    screen.getByRole('heading', LIST_HEADING).element().nextElementSibling,
  ).toBeNull();
});

it.each([
  {
    from: '/',
    before: '30 job applications',
    after: '8 matching job applications',
  },
  {
    from: '/?q=acme',
    before: '8 matching job applications',
    after: '30 job applications',
  },
])(
  'keeps "$before" with the cards it counts until the next view of $from loads',
  async ({ from, before, after }) => {
    const { answerAllowed, allowAnswer } = holdsAnswer();
    let requestCount = 0;
    const screen = await renderList({
      url: from,
      handler: http.get(
        '/api/job-applications',
        async ({ request, response }) => {
          requestCount += 1;
          if (requestCount > 1) {
            await answerAllowed;
          }
          const isSearch = new URL(request.url).searchParams.has('q');
          return response(200).json(
            pageOf({ content: [ACME], totalElements: isSearch ? 8 : 30 }),
          );
        },
      ),
    });
    const line = screen.getByText(before, { exact: true });
    await expect.element(line).toBeVisible();

    await searchFor({ screen, text: from === '/' ? 'acme' : '' });

    await expect.poll(() => requestCount).toBe(2);
    await expect
      .element(screen.getByRole('list', { name: 'Job applications' }))
      .toHaveAttribute('aria-busy', 'true');
    expect(getCounts(screen)).toEqual([before]);
    await expect
      .poll(() => Number(getComputedStyle(line.element()).opacity))
      .toBeLessThan(1);

    allowAnswer();

    await expect
      .element(screen.getByText(after, { exact: true }))
      .toBeVisible();
    expect(getCounts(screen)).toEqual([after]);
  },
);

it.each(WIDTHS)(
  'keeps the toolbar in place from the first load to the cards, to no matches and back, %ipx wide',
  async (width) => {
    await setViewport({ width });
    const firstLoad = holdsAnswer();
    const secondLoad = holdsAnswer();
    let requestCount = 0;
    const screen = await renderList({
      url: '/',
      handler: http.get(
        '/api/job-applications',
        async ({ request, response }) => {
          requestCount += 1;
          const searchText = new URL(request.url).searchParams.get('q');
          if (searchText === null) {
            await firstLoad.answerAllowed;
            return response(200).json(EVERYTHING);
          }
          if (searchText === 'acme') {
            await secondLoad.answerAllowed;
            return response(200).json(
              pageOf({ content: [ACME], totalElements: 1000 }),
            );
          }
          return response(200).json(NO_MATCHES);
        },
      ),
    });
    const search = getSearchBox(screen);
    await expect.poll(() => requestCount).toBe(1);
    await document.fonts.ready;
    const top = getTop(search);
    expect(isCountShimmering(screen)).toBe(true);
    expect(getCounts(screen)).toEqual([]);

    firstLoad.allowAnswer();
    await expect
      .element(screen.getByText('30 job applications', { exact: true }))
      .toBeVisible();
    expect(getTop(search)).toBe(top);

    await searchFor({ screen, text: 'nowhere' });
    await expect
      .element(screen.getByText('0 matching job applications', { exact: true }))
      .toBeVisible();
    expect(getTop(search)).toBe(top);

    await waitForViewTransition();
    await searchFor({ screen, text: 'acme' });
    await expect.poll(() => isCountShimmering(screen)).toBe(true);
    expect(getCounts(screen)).toEqual([]);
    expect(getTop(search)).toBe(top);

    secondLoad.allowAnswer();
    await expect
      .element(
        screen.getByText('1000 matching job applications', { exact: true }),
      )
      .toBeVisible();
    expect(getTop(search)).toBe(top);
  },
);

it('leaves the line empty when the load fails, with the toolbar in place', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderList({
    url: '/',
    handler: http.get('/api/job-applications', async ({ response }) => {
      await answerAllowed;
      return response(500).json(SERVER_ERROR, { headers: problemHeaders });
    }),
  });
  const search = getSearchBox(screen);
  await expect.element(search).toBeVisible();
  await document.fonts.ready;
  const top = getTop(search);

  allowAnswer();

  await expect
    .element(
      screen.getByText("Couldn't load your job applications.", { exact: true }),
    )
    .toBeVisible();
  expect(isCountShimmering(screen)).toBe(false);
  expect(getCounts(screen)).toEqual([]);
  expect(getTop(search)).toBe(top);
});

it.each([
  { previousView: 'cards', url: '/?q=acme', page: EVERYTHING },
  { previousView: 'no matches', url: '/?q=nowhere', page: NO_MATCHES },
])(
  'keeps the error state while trying again after a view with $previousView',
  async ({ url, page }) => {
    const { answerAllowed } = holdsAnswer();
    let failedCount = 0;
    const screen = await renderList({
      url,
      handler: http.get(
        '/api/job-applications',
        async ({ request, response }) => {
          if (new URL(request.url).searchParams.has('q')) {
            return response(200).json(page);
          }
          failedCount += 1;
          if (failedCount > 1) {
            await answerAllowed;
          }
          return response(500).json(SERVER_ERROR, { headers: problemHeaders });
        },
      ),
    });
    await expect
      .element(screen.getByText(/^\d+ matching job applications$/))
      .toBeVisible();
    await searchFor({ screen, text: '' });
    const tryAgain = screen.getByRole('button', { name: 'Try again' });

    await tryAgain.click();

    await expect.poll(() => failedCount).toBe(2);
    await expect.element(tryAgain).toHaveAttribute('aria-busy', 'true');
    await expect
      .element(
        screen.getByText("Couldn't load your job applications.", {
          exact: true,
        }),
      )
      .toBeVisible();
    expect(getCounts(screen)).toEqual([]);
    expect(screen.getByRole('heading', { name: 'Acme' }).all()).toEqual([]);
  },
);

it('shows skeletons, not an error that has been retried, while a later search loads', async () => {
  const { answerAllowed } = holdsAnswer();
  let requestCount = 0;
  const screen = await renderList({
    url: '/',
    handler: http.get(
      '/api/job-applications',
      async ({ request, response }) => {
        requestCount += 1;
        if (requestCount === 1) {
          return response(500).json(SERVER_ERROR, { headers: problemHeaders });
        }
        const searchText = new URL(request.url).searchParams.get('q');
        if (searchText === 'acme') {
          await answerAllowed;
        }
        return response(200).json(
          searchText === null ? EVERYTHING : NO_MATCHES,
        );
      },
    ),
  });
  await screen.getByRole('button', { name: 'Try again' }).click();
  await expect
    .element(screen.getByText('30 job applications', { exact: true }))
    .toBeVisible();
  await searchFor({ screen, text: 'nowhere' });
  await expect
    .element(screen.getByText('0 matching job applications', { exact: true }))
    .toBeVisible();
  await waitForViewTransition();

  await searchFor({ screen, text: 'acme' });

  await expect.poll(() => isCountShimmering(screen)).toBe(true);
  expect(getCounts(screen)).toEqual([]);
  await expect
    .element(screen.getByRole('list', { name: 'Job applications' }))
    .toHaveAttribute('aria-busy', 'true');
  expect(screen.getByRole('button', { name: 'Try again' }).all()).toEqual([]);
});

it('keeps the cards while a view loads again whose retry had failed', async () => {
  const { answerAllowed } = holdsAnswer();
  let failedCount = 0;
  const screen = await renderList({
    url: '/',
    handler: http.get(
      '/api/job-applications',
      async ({ request, response }) => {
        if (new URL(request.url).searchParams.has('q')) {
          return response(200).json(EVERYTHING);
        }
        failedCount += 1;
        if (failedCount > 2) {
          await answerAllowed;
        }
        return response(500).json(SERVER_ERROR, { headers: problemHeaders });
      },
    ),
  });
  const tryAgain = screen.getByRole('button', { name: 'Try again' });
  await tryAgain.click();
  await expect.poll(() => failedCount).toBe(2);
  await expect.element(tryAgain).toBeEnabled();
  await searchFor({ screen, text: 'acme' });
  const card = screen.getByRole('heading', { name: 'Acme' });
  await expect.element(card).toBeVisible();
  await waitForViewTransition();

  await searchFor({ screen, text: '' });

  await expect.poll(() => failedCount).toBe(3);
  await expect.element(card).toBeVisible();
  expect(getCounts(screen)).toEqual(['30 matching job applications']);
  expect(tryAgain.all()).toEqual([]);
});
