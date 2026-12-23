import { HttpResponse } from 'msw';
import { expect, it, onTestFinished } from 'vitest';
import { commands, userEvent } from 'vitest/browser';

import { holdClosing } from '@/test/animations.ts';
import { loseConnection } from '@/test/connection.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_NOT_FOUND,
  ACME_PATH,
  answersAcme,
  answersJobApplications,
  LIST_HEADING,
  pageOf,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import {
  answerProblem,
  answersCurrentUser,
  answersRefresh,
  problemHeaders,
} from '@/test/logIn.ts';
import { expectCannotClose, expectStaysOpen } from '@/test/modals.ts';
import { deleteRecruiterNote, fakesAcmeGone } from '@/test/noteChanges.ts';
import { renderAcmeNotes } from '@/test/renderAcmeNotes.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { getToasts } from '@/test/toasts.ts';
import { setViewport } from '@/test/viewport.ts';

const GLOBEX = {
  ...ACME,
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a02',
  company: 'Globex',
};

// Short enough that the detail page scrolls.
const SHORT_VIEWPORT_HEIGHT = 300;
const SCROLL_DISTANCE = 200;

// Long enough for an answer, and the reload or toast it causes, to show.
const ANSWER_SETTLE_MS = 400;

const DELETED_MESSAGE = 'Deleted Backend Developer at Acme';
const GONE_MESSAGE =
  "Couldn't find that job application. It may have been deleted.";

const answersList = answersJobApplications(pageOf({ content: [] }));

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

// A Note's delete stays unanswered until `answerNoteGone()`, which answers it
// with "Job application not found".
async function askToDeleteAcmeWithNoteBeingDeleted(
  answerDelete: () => Promise<Response> | Response,
) {
  const { handlers, answerGone } = fakesAcmeGone();
  const screen = await renderAcmeNotes({
    handlers: [
      ...handlers,
      http.delete('/api/job-applications/{id}', async ({ response }) =>
        response.untyped(await answerDelete()),
      ),
    ],
  });
  await deleteRecruiterNote(screen);
  // The Note's confirmation has a "Delete" too, until it has closed.
  await expect.poll(() => screen.getByRole('dialog').all()).toHaveLength(0);
  await screen.getByRole('button', { name: 'Delete', exact: true }).click();
  const confirmation = screen.getByRole('dialog', {
    name: 'Delete this job application?',
  });
  return {
    screen,
    confirmation,
    confirmDelete: confirmation.getByRole('button', { name: 'Delete' }),
    answerNoteGone: async () => {
      answerGone();
      await new Promise((resolve) => setTimeout(resolve, ANSWER_SETTLE_MS));
    },
  };
}

type Screen = Awaited<ReturnType<typeof renderRoute>>;

async function expectListWithOneToast({
  screen,
  message,
}: {
  screen: Screen;
  message: string;
}) {
  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  await expect.element(getToasts(screen).first()).toBeVisible();
  // A second one could still be on its way.
  await new Promise((resolve) => setTimeout(resolve, ANSWER_SETTLE_MS));
  expect(
    getToasts(screen)
      .all()
      .map((toast) => toast.element().textContent),
  ).toEqual([message]);
  expect(screen.router.state.location.href).toBe('/');
}

// The delete stays unanswered until allowAnswer().
async function askToDeleteAcmeWithHeldAnswer() {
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
  return { screen, confirmation, confirmDelete, allowAnswer };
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
    .element(screen.getByText(DELETED_MESSAGE, { exact: true }))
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
  const { screen, confirmation, confirmDelete, allowAnswer } =
    await askToDeleteAcmeWithHeldAnswer();

  await confirmDelete.click();

  await expect.element(confirmDelete).toHaveAttribute('aria-busy', 'true');
  await expect.element(confirmDelete).toBeDisabled();
  await expectCannotClose(confirmation);
  await confirmation.getByRole('button', { name: 'Close' }).click();
  await expectStaysOpen(confirmation);

  allowAnswer();

  await expect
    .element(screen.getByText(DELETED_MESSAGE, { exact: true }))
    .toBeVisible();
});

it("can't be closed by Escape while deleting with a tooltip showing", async () => {
  const { screen, confirmation, confirmDelete, allowAnswer } =
    await askToDeleteAcmeWithHeldAnswer();
  await confirmDelete.click();
  await expect.element(confirmDelete).toBeDisabled();
  await confirmation.getByRole('button', { name: 'Close' }).hover();
  await expect
    .element(screen.getByText('Close', { exact: true }))
    .toBeVisible();

  await expectCannotClose(confirmation);

  allowAnswer();

  await expect
    .element(screen.getByText(DELETED_MESSAGE, { exact: true }))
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
    .element(screen.getByText(GONE_MESSAGE, { exact: true }))
    .toBeVisible();
  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Job applications' }),
    )
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});

it('shows only the "Deleted" toast when a Note\'s delete finds the Job Application gone just after its own delete succeeds', async () => {
  const { screen, confirmation, confirmDelete, answerNoteGone } =
    await askToDeleteAcmeWithNoteBeingDeleted(
      () => new HttpResponse(null, { status: 204 }),
    );
  const { expectClosingHeld, finishClosing } = await holdClosing(confirmation);
  await confirmDelete.click();
  await expectClosingHeld();

  await answerNoteGone();

  expect(screen.router.state.location.pathname).toBe(ACME_PATH);
  finishClosing();
  await expectListWithOneToast({ screen, message: DELETED_MESSAGE });
});

it.for([
  {
    answered: 'succeeds',
    answer: () => new HttpResponse(null, { status: 204 }),
    message: DELETED_MESSAGE,
  },
  {
    answered: 'finds it already deleted',
    answer: () => answerProblem(ACME_NOT_FOUND),
    message: GONE_MESSAGE,
  },
  {
    answered: 'fails',
    answer: () => answerProblem(SERVER_ERROR),
    message: GONE_MESSAGE,
  },
  {
    answered: 'gets no answer',
    answer: () => HttpResponse.error(),
    message: GONE_MESSAGE,
  },
])(
  "waits for the Job Application's own delete when a Note's finds it gone meanwhile, then shows one toast when it $answered",
  async ({ answer, message }) => {
    const { answerAllowed, allowAnswer } = holdsAnswer();
    const { screen, confirmation, confirmDelete, answerNoteGone } =
      await askToDeleteAcmeWithNoteBeingDeleted(async () => {
        await answerAllowed;
        return answer();
      });
    await confirmDelete.click();
    await expect.element(confirmDelete).toBeDisabled();

    await answerNoteGone();

    await expect.element(confirmation).toBeVisible();
    expect(screen.router.state.location.pathname).toBe(ACME_PATH);
    allowAnswer();
    await expectListWithOneToast({ screen, message });
  },
);

it("sends the User to the list with a message when a Note's delete finds the Job Application gone after its own delete failed", async () => {
  const { screen, confirmation, confirmDelete, answerNoteGone } =
    await askToDeleteAcmeWithNoteBeingDeleted(() =>
      answerProblem(SERVER_ERROR),
    );
  await confirmDelete.click();
  await expect
    .element(confirmation.getByRole('alert'))
    .toHaveTextContent("Couldn't delete the job application. Try again.");

  await answerNoteGone();

  await expectListWithOneToast({ screen, message: GONE_MESSAGE });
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
  await setViewport({ height: SHORT_VIEWPORT_HEIGHT });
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
