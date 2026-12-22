import { HttpResponse } from 'msw';
import { expect, it, onTestFinished } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { loseConnection } from '@/test/connection.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_NOT_FOUND,
  answersJobApplications,
  pageOf,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import {
  answersCurrentUser,
  answersRefresh,
  problemHeaders,
} from '@/test/logIn.ts';
import { expectStaysOpen } from '@/test/modals.ts';
import { renderRoute } from '@/test/renderRoute.tsx';

const ACME_PATH = `/job-applications/${ACME.id}`;

const GLOBEX = {
  ...ACME,
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a02',
  company: 'Globex',
};

const answersAcme = http.get('/api/job-applications/{id}', ({ response }) =>
  response(200).json(ACME),
);

// The test browser's default viewport, and one short enough that the detail
// page scrolls.
const VIEWPORT = { width: 414, height: 896 };
const SHORT_VIEWPORT_HEIGHT = 300;
const SCROLL_DISTANCE = 200;

const answersList = answersJobApplications(pageOf({ content: [] }));

// The toasts on screen, whether or not a modal makes them inert.
function getToasts(screen: Awaited<ReturnType<typeof renderRoute>>) {
  return screen
    .getByRole('region', { name: /^Notifications/ })
    .getByRole('listitem');
}

async function renderAcme({
  handlers = [],
}: { handlers?: Parameters<typeof renderRoute>[0]['handlers'] } = {}) {
  const screen = await renderRoute({
    url: ACME_PATH,
    handlers: [answersRefresh, answersCurrentUser, ...handlers, answersAcme],
  });
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();
  return screen;
}

it('asks before deleting, naming the Job Application and its Notes, with Cancel focused', async () => {
  const screen = await renderAcme();

  await screen.getByRole('button', { name: 'Delete' }).click();

  const confirmation = screen.getByRole('dialog', {
    name: 'Delete this job application?',
  });
  await expect.element(confirmation).toBeVisible();
  await expect
    .element(confirmation)
    .toHaveAccessibleDescription(
      "Backend Developer at Acme and all its notes will be deleted. This can't be undone.",
    );
  await expect
    .element(confirmation.getByRole('button', { name: 'Cancel' }))
    .toHaveFocus();
});

it.for(['Cancel', 'Escape'])(
  'changes nothing when the User closes the confirmation with %s, and returns focus to Delete',
  async (way) => {
    let deleteRequestCount = 0;
    const screen = await renderAcme({
      handlers: [
        http.delete('/api/job-applications/{id}', ({ response }) => {
          deleteRequestCount += 1;
          return response(204).empty();
        }),
      ],
    });
    const deleteButton = screen.getByRole('button', { name: 'Delete' });
    await deleteButton.click();
    const confirmation = screen.getByRole('dialog', {
      name: 'Delete this job application?',
    });
    await expect.element(confirmation).toBeVisible();

    await (way === 'Cancel'
      ? confirmation.getByRole('button', { name: 'Cancel' }).click()
      : userEvent.keyboard('{Escape}'));

    await expect.element(confirmation).not.toBeInTheDocument();
    await expect.element(deleteButton).toHaveFocus();
    expect(screen.router.state.location.pathname).toBe(ACME_PATH);
    expect(deleteRequestCount).toBe(0);
  },
);

it('deletes the Job Application on confirm and lands on the list without it, with a toast', async () => {
  let isAcmeDeleted = false;
  const deletedIds: string[] = [];
  const screen = await renderRoute({
    url: '/?status=interview',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersAcme,
      http.get('/api/job-applications', ({ response }) =>
        response(200).json(
          pageOf({ content: isAcmeDeleted ? [GLOBEX] : [ACME, GLOBEX] }),
        ),
      ),
      http.delete('/api/job-applications/{id}', ({ params, response }) => {
        deletedIds.push(params.id);
        isAcmeDeleted = true;
        return response(204).empty();
      }),
    ],
  });
  await screen.getByRole('link', { name: /^Acme/ }).click();
  await screen.getByRole('button', { name: 'Delete' }).click();

  await screen
    .getByRole('dialog', { name: 'Delete this job application?' })
    .getByRole('button', { name: 'Delete' })
    .click();

  await expect
    .element(
      screen.getByText('Deleted Backend Developer at Acme', { exact: true }),
    )
    .toBeVisible();
  await expect
    .element(screen.getByRole('heading', { level: 2, name: 'Globex' }))
    .toBeVisible();
  expect(
    screen.getByRole('heading', { level: 2, name: 'Acme' }).all(),
  ).toHaveLength(0);
  expect(screen.router.state.location.href).toBe('/');
  expect(deletedIds).toEqual([ACME.id]);
});

it("shows Delete loading while deleting, and the confirmation can't be closed meanwhile", async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderAcme({
    handlers: [
      answersList,
      http.delete('/api/job-applications/{id}', async ({ response }) => {
        await answerAllowed;
        return response(204).empty();
      }),
    ],
  });
  await screen.getByRole('button', { name: 'Delete' }).click();
  const confirmation = screen.getByRole('dialog', {
    name: 'Delete this job application?',
  });
  const confirmDelete = confirmation.getByRole('button', { name: 'Delete' });

  await confirmDelete.click();

  await expect.element(confirmDelete).toHaveAttribute('aria-busy', 'true');
  await expect.element(confirmDelete).toBeDisabled();
  await userEvent.keyboard('{Escape}');
  await userEvent.keyboard('{Escape}');
  await confirmation.getByRole('button', { name: 'Close' }).click();
  await expectStaysOpen(confirmation);

  allowAnswer();

  await expect
    .element(
      screen.getByText('Deleted Backend Developer at Acme', { exact: true }),
    )
    .toBeVisible();
});

it.for([
  {
    failure: 'a server error',
    answer: () => HttpResponse.json(SERVER_ERROR, { status: 500 }),
    message: "Couldn't delete the job application. Try again.",
  },
  {
    failure: 'no answer',
    answer: () => Response.error(),
    message: "Can't reach the server. Check your connection.",
  },
])(
  'says inside the confirmation when deleting gets $failure, with no toast, and lets the User try again',
  async ({ answer, message }) => {
    let deleteRequestCount = 0;
    const screen = await renderAcme({
      handlers: [
        http.delete('/api/job-applications/{id}', ({ response }) => {
          deleteRequestCount += 1;
          return response.untyped(answer());
        }),
      ],
    });
    await screen.getByRole('button', { name: 'Delete' }).click();
    const confirmation = screen.getByRole('dialog', {
      name: 'Delete this job application?',
    });
    const confirmDelete = confirmation.getByRole('button', { name: 'Delete' });

    await confirmDelete.click();

    await expect
      .element(confirmation.getByRole('alert'))
      .toHaveTextContent(message);
    await expect.element(confirmDelete).toBeEnabled();
    expect(getToasts(screen).all()).toHaveLength(0);

    await confirmDelete.click();

    await expect.poll(() => deleteRequestCount).toBe(2);
    await expect.element(confirmation).toBeVisible();
    expect(screen.router.state.location.pathname).toBe(ACME_PATH);
  },
);

it("says the server can't be reached when deleting with the connection lost", async () => {
  const screen = await renderAcme({
    handlers: [
      http.delete('/api/job-applications/{id}', ({ response }) =>
        response.untyped(Response.error()),
      ),
    ],
  });
  await screen.getByRole('button', { name: 'Delete' }).click();
  const confirmation = screen.getByRole('dialog', {
    name: 'Delete this job application?',
  });
  loseConnection();

  await confirmation.getByRole('button', { name: 'Delete' }).click();

  await expect
    .element(confirmation.getByRole('alert'))
    .toHaveTextContent("Can't reach the server. Check your connection.");
});

it('sends the User to the list with a message when the Job Application was already deleted elsewhere', async () => {
  const screen = await renderAcme({
    handlers: [
      answersList,
      http.delete('/api/job-applications/{id}', ({ response }) =>
        response(404).json(ACME_NOT_FOUND, { headers: problemHeaders }),
      ),
    ],
  });
  await screen.getByRole('button', { name: 'Delete' }).click();

  await screen
    .getByRole('dialog', { name: 'Delete this job application?' })
    .getByRole('button', { name: 'Delete' })
    .click();

  await expect
    .element(
      screen.getByText(
        "Couldn't find that job application. It may have been deleted.",
        { exact: true },
      ),
    )
    .toBeVisible();
  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Job applications' }),
    )
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});

it('stays open when the User clicks the backdrop', async () => {
  const screen = await renderAcme();
  await screen.getByRole('button', { name: 'Delete' }).click();
  const confirmation = screen.getByRole('dialog', {
    name: 'Delete this job application?',
  });
  await expect.element(confirmation).toBeVisible();

  await userEvent.click(document.body, {
    position: { x: 2, y: 2 },
    force: true,
  });

  await expectStaysOpen(confirmation);
});

it('keeps the page behind from being clicked or scrolled while the confirmation is open', async () => {
  await page.viewport(VIEWPORT.width, SHORT_VIEWPORT_HEIGHT);
  onTestFinished(() => page.viewport(VIEWPORT.width, VIEWPORT.height));
  const screen = await renderAcme();
  const backLink = screen
    .getByRole('link', { name: 'Back to the list' })
    .element();
  await screen.getByRole('button', { name: 'Delete' }).click();
  const confirmation = screen.getByRole('dialog', {
    name: 'Delete this job application?',
  });
  await expect.element(confirmation).toBeVisible();

  await userEvent.click(backLink, { force: true });
  await userEvent.wheel(confirmation, { delta: { y: SCROLL_DISTANCE } });
  await confirmation.getByRole('button', { name: 'Cancel' }).click();

  await expect.element(confirmation).not.toBeInTheDocument();
  expect(window.scrollY).toBe(0);
  expect(screen.router.state.location.pathname).toBe(ACME_PATH);
});

it('still opens and closes with reduced motion', async () => {
  await commands.emulateReducedMotion('reduce');
  onTestFinished(() => commands.emulateReducedMotion(null));
  const screen = await renderAcme();
  await screen.getByRole('button', { name: 'Delete' }).click();
  const confirmation = screen.getByRole('dialog', {
    name: 'Delete this job application?',
  });
  await expect.element(confirmation).toBeVisible();

  await userEvent.keyboard('{Escape}');

  await expect.element(confirmation).not.toBeInTheDocument();
});
