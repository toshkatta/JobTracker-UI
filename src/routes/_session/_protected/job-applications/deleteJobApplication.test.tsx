import { HttpResponse } from 'msw';
import { expect, it, onTestFinished } from 'vitest';
import { commands, userEvent } from 'vitest/browser';

import { holdClosing } from '@/test/animations.ts';
import { clickAtOnce } from '@/test/clickAtOnce.ts';
import { loseConnection } from '@/test/connection.ts';
import {
  answerDeleted,
  answerServerError,
  askToDeleteJobApplication,
  DELETE_FAILED_MESSAGE,
  DELETE_UNREACHABLE_MESSAGE,
  DELETED_MESSAGE,
  deleteJobApplication,
  getCompanies,
  holdsAcmeDelete,
} from '@/test/deleteAcme.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_NOT_FOUND,
  ACME_PATH,
  answersAcme,
  answersAcmeAndGlobex,
  answersJobApplications,
  GLOBEX,
  GLOBEX_PATH,
  LIST_HEADING,
  pageOf,
} from '@/test/jobApplications.ts';
import {
  answerProblem,
  answersCurrentUser,
  answersRefresh,
} from '@/test/logIn.ts';
import { expectStaysOpen, getDiscardConfirmation } from '@/test/modals.ts';
import { nextResolvedLocation } from '@/test/navigation.ts';
import { deleteRecruiterNote, fakesAcmeGone } from '@/test/noteChanges.ts';
import { answersNotes } from '@/test/notes.ts';
import { renderAcmeNotes } from '@/test/renderAcmeNotes.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { expectNoToast, expectOnlyToast } from '@/test/toasts.ts';
import { setViewport } from '@/test/viewport.ts';

const INITECH = {
  ...ACME,
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a03',
  company: 'Initech',
};

// Short enough that the detail page scrolls.
const SHORT_VIEWPORT_HEIGHT = 300;
const SCROLL_DISTANCE = 200;

// Long enough for an answer, and the reload or toast it causes, to show.
const ANSWER_SETTLE_MS = 400;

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

// History: the list, Acme's page, the list, and the list in place of the page
// Acme was deleted from.
async function deleteAcmeOnSecondVisit(answer?: () => Response) {
  const { handler, answerDelete } = holdsAcmeDelete(answer);
  let isAcmeGone = false;
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      handler,
      http.get('/api/job-applications/{id}', ({ response }) =>
        isAcmeGone
          ? response.untyped(answerProblem(ACME_NOT_FOUND))
          : response(200).json(ACME),
      ),
      http.get('/api/job-applications', ({ response }) =>
        response(200).json(
          pageOf({ content: isAcmeGone ? [GLOBEX] : [ACME, GLOBEX] }),
        ),
      ),
      answersNotes([]),
    ],
  });
  await screen.getByRole('link', { name: /^Acme/ }).click();
  await screen.getByRole('link', { name: 'Back to the list' }).click();
  await screen.getByRole('link', { name: /^Acme/ }).click();
  await deleteJobApplication(screen);
  await expect.poll(() => getCompanies(screen)).toEqual(['Globex']);
  return {
    screen,
    answerDelete,
    forgetAcme: () => {
      isAcmeGone = true;
    },
    goBackToAcme: async () => {
      const list = nextResolvedLocation(screen.router);
      screen.router.history.back();
      await list;
      const landed = nextResolvedLocation(screen.router);
      screen.router.history.back();
      return landed;
    },
  };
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

it('leaves for the list without the Job Application before the API answers', async () => {
  const { handler, answerDelete } = holdsAcmeDelete();
  const screen = await renderAcme({
    handlers: [
      handler,
      answersJobApplications(pageOf({ content: [ACME, GLOBEX] })),
    ],
  });

  await deleteJobApplication(screen);

  await expect
    .element(screen.getByRole('link', { name: /^Globex/ }))
    .toBeVisible();
  expect(screen.getByRole('link', { name: /^Acme/ }).all()).toHaveLength(0);
  expect(screen.router.state.location.href).toBe('/');
  await expectNoToast(screen);

  answerDelete();

  await expect
    .element(screen.getByText(DELETED_MESSAGE, { exact: true }))
    .toBeVisible();
});

it('leaves with text in the "New note" box without asking, before the API answers', async () => {
  const { handler } = holdsAcmeDelete();
  const screen = await renderAcmeNotes({ handlers: [handler] });
  await screen.getByRole('textbox', { name: 'New note' }).fill('Half-written');

  await deleteJobApplication(screen);

  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  expect(getDiscardConfirmation(screen).all()).toHaveLength(0);
});

it.for([
  { written: 'with a trailing slash', url: `${ACME_PATH}/` },
  { written: 'in capitals', url: `/job-applications/${ACME.id.toUpperCase()}` },
])(
  'leaves for the list, and stays there until the answer, when the URL has the id $written',
  async ({ url }) => {
    const { handler } = holdsAcmeDelete();
    const screen = await renderRoute({
      url,
      handlers: [
        answersRefresh,
        answersCurrentUser,
        answersAcme,
        answersNotes([]),
        answersJobApplications(pageOf({ content: [ACME, GLOBEX] })),
        handler,
      ],
    });

    await deleteJobApplication(screen);

    await expect.poll(() => getCompanies(screen)).toEqual(['Globex']);

    await screen.router.navigate({ href: url });

    expect(screen.router.state.location.href).toBe('/');
  },
);

it('says it was deleted on whatever page the User is on once the API answers', async () => {
  const { handler, answerDelete } = holdsAcmeDelete();
  const screen = await renderAcme({
    handlers: [
      handler,
      answersAcmeAndGlobex,
      answersJobApplications(pageOf({ content: [ACME, GLOBEX] })),
    ],
  });
  await deleteJobApplication(screen);
  await screen.getByRole('link', { name: /^Globex/ }).click();
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Globex' }))
    .toBeVisible();

  answerDelete();

  await expectOnlyToast({ screen, message: DELETED_MESSAGE });
  expect(screen.router.state.location.pathname).toBe(GLOBEX_PATH);
});

it.for([
  {
    answered: 'Job application not found',
    answer: () => answerProblem(ACME_NOT_FOUND),
    message: GONE_MESSAGE,
    companies: ['Globex'],
  },
  {
    answered: 'a server error',
    answer: answerServerError,
    message: DELETE_FAILED_MESSAGE,
    companies: ['Acme', 'Globex'],
  },
  {
    answered: 'nothing',
    answer: () => HttpResponse.error(),
    message: DELETE_UNREACHABLE_MESSAGE,
    companies: ['Acme', 'Globex'],
  },
])(
  'says how the delete went when it is answered with $answered, and asks for the list again',
  async ({ answer, message, companies }) => {
    const { handler, answerDelete } = holdsAcmeDelete(answer);
    let listRequestCount = 0;
    const screen = await renderAcme({
      handlers: [
        handler,
        http.get('/api/job-applications', ({ response }) => {
          listRequestCount += 1;
          return response(200).json(
            pageOf({
              content: companies.includes('Acme') ? [ACME, GLOBEX] : [GLOBEX],
            }),
          );
        }),
      ],
    });
    await deleteJobApplication(screen);
    await expect.poll(() => getCompanies(screen)).toEqual(['Globex']);
    expect(listRequestCount).toBe(1);

    answerDelete();

    await expectOnlyToast({ screen, message });
    expect(getCompanies(screen)).toEqual(companies);
    expect(listRequestCount).toBe(2);
  },
);

it("says the delete failed when it's confirmed with the connection lost", async () => {
  const screen = await renderAcme({
    handlers: [
      answersList,
      http.delete('/api/job-applications/{id}', ({ response }) =>
        response.untyped(Response.error()),
      ),
    ],
  });
  const { confirmDelete } = await askToDeleteJobApplication(screen);
  loseConnection();

  await confirmDelete.click();

  await expectOnlyToast({
    screen,
    message: DELETE_UNREACHABLE_MESSAGE,
  });
});

it('brings back only the one whose delete failed, and names it', async () => {
  const { handler, answerDelete } = holdsAcmeDelete(answerServerError);
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let isGlobexDeleted = false;
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersAcmeAndGlobex,
      handler,
      http.delete('/api/job-applications/{id}', async ({ response }) => {
        await answerAllowed;
        isGlobexDeleted = true;
        return response(204).empty();
      }),
      http.get('/api/job-applications', ({ response }) =>
        response(200).json(
          pageOf({
            content: isGlobexDeleted
              ? [ACME, INITECH]
              : [ACME, GLOBEX, INITECH],
          }),
        ),
      ),
    ],
  });
  await screen.getByRole('link', { name: /^Acme/ }).click();
  await deleteJobApplication(screen);
  await screen.getByRole('link', { name: /^Globex/ }).click();
  await deleteJobApplication(screen);
  await expect.poll(() => getCompanies(screen)).toEqual(['Initech']);

  answerDelete();

  await expectOnlyToast({
    screen,
    message: DELETE_FAILED_MESSAGE,
  });
  expect(getCompanies(screen)).toEqual(['Acme', 'Initech']);

  allowAnswer();

  await expect
    .element(
      screen.getByText('Deleted Backend Developer at Globex', { exact: true }),
    )
    .toBeVisible();
  expect(getCompanies(screen)).toEqual(['Acme', 'Initech']);
});

it.for(
  [
    {
      answered: 'succeeds',
      answer: answerDeleted,
      message: DELETED_MESSAGE,
    },
    {
      answered: 'fails',
      answer: answerServerError,
      message: DELETE_FAILED_MESSAGE,
    },
  ].flatMap((ownDelete) => [
    { ...ownDelete, when: 'before' as const },
    { ...ownDelete, when: 'after' as const },
  ]),
)(
  "shows one toast when a Note's delete finds the Job Application gone $when its own delete $answered",
  async ({ answer, message, when }) => {
    const note = fakesAcmeGone();
    const { handler, answerDelete } = holdsAcmeDelete(answer);
    const screen = await renderAcmeNotes({
      handlers: [...note.handlers, handler],
    });
    await deleteRecruiterNote(screen);
    // The Note's confirmation has a "Delete" too, until it has closed.
    await expect.poll(() => screen.getByRole('dialog').all()).toHaveLength(0);
    const { confirmation, confirmDelete } =
      await askToDeleteJobApplication(screen);
    // Its page is still on screen while the confirmation closes.
    const { expectClosingHeld, finishClosing } =
      await holdClosing(confirmation);
    await confirmDelete.click();
    await expectClosingHeld();
    const answersInOrder =
      when === 'before'
        ? [note.answerGone, answerDelete]
        : [answerDelete, note.answerGone];

    for (const answerNext of answersInOrder) {
      answerNext();
      await new Promise((resolve) => setTimeout(resolve, ANSWER_SETTLE_MS));
      expect(screen.router.state.location.pathname).toBe(ACME_PATH);
    }
    finishClosing();

    await expectOnlyToast({ screen, message });
    expect(screen.router.state.location.href).toBe('/');
  },
);

it('goes to the list with no toast when the User goes back to its page before the answer', async () => {
  const { screen, goBackToAcme } = await deleteAcmeOnSecondVisit();

  await goBackToAcme();

  await expect.poll(() => screen.router.state.location.href).toBe('/');
  await expectNoToast(screen);
  expect(getCompanies(screen)).toEqual(['Globex']);
  expect(screen.router.state.location.href).toBe('/');
});

it("goes to the list saying it couldn't be found when the User goes back to its page after a success", async () => {
  const { screen, goBackToAcme, answerDelete, forgetAcme } =
    await deleteAcmeOnSecondVisit();
  forgetAcme();
  answerDelete();
  await expectOnlyToast({ screen, message: DELETED_MESSAGE });

  await goBackToAcme();

  await expect
    .element(screen.getByText(GONE_MESSAGE, { exact: true }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});

it('opens its page as usual when the User goes back to it after a failure', async () => {
  const { screen, goBackToAcme, answerDelete } =
    await deleteAcmeOnSecondVisit(answerServerError);
  answerDelete();
  await expectOnlyToast({
    screen,
    message: DELETE_FAILED_MESSAGE,
  });

  const landed = await goBackToAcme();

  expect(landed.pathname).toBe(ACME_PATH);
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();
});

it('leaves the User where they went when they go back while the confirmation closes', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const { handler, answerDelete } = holdsAcmeDelete();
  let isGoingBack = false;
  const screen = await renderRoute({
    url: GLOBEX_PATH,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      handler,
      http.get('/api/job-applications/{id}', async ({ params, response }) => {
        if (params.id === ACME.id) {
          return response(200).json(ACME);
        }
        if (isGoingBack) {
          await answerAllowed;
        }
        return response(200).json(GLOBEX);
      }),
      answersList,
      answersNotes([]),
    ],
  });
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Globex' }))
    .toBeVisible();
  await screen.router.navigate({ href: ACME_PATH });
  const { confirmation, confirmDelete } =
    await askToDeleteJobApplication(screen);
  const { expectClosingHeld, finishClosing } = await holdClosing(confirmation);
  await confirmDelete.click();
  await expectClosingHeld();

  // Acme's page stays on screen until Globex's has loaded.
  isGoingBack = true;
  const landed = nextResolvedLocation(screen.router);
  screen.router.history.back();
  finishClosing();
  await new Promise((resolve) => setTimeout(resolve, ANSWER_SETTLE_MS));
  allowAnswer();

  expect((await landed).pathname).toBe(GLOBEX_PATH);
  answerDelete();
  await expectOnlyToast({ screen, message: DELETED_MESSAGE });
  expect(screen.router.state.location.pathname).toBe(GLOBEX_PATH);
});

it('sends one request when the User presses Delete again while the confirmation closes', async () => {
  const { handler, answerDelete, getRequestCount } = holdsAcmeDelete();
  const screen = await renderAcme({ handlers: [handler, answersList] });
  // The confirmation has a "Delete" too, after the page's.
  const pageDelete = screen
    .getByRole('button', { name: 'Delete', exact: true })
    .first();
  const { confirmation, confirmDelete } =
    await askToDeleteJobApplication(screen);
  const { expectClosingHeld, finishClosing } = await holdClosing(confirmation);
  await confirmDelete.click();
  await expectClosingHeld();

  clickAtOnce(confirmDelete);
  clickAtOnce(pageDelete);
  finishClosing();

  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  answerDelete();
  await expectOnlyToast({ screen, message: DELETED_MESSAGE });
  expect(getRequestCount()).toBe(1);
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
