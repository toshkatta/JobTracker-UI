import { HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';

import { answerDeleted, answerServerError } from '@/test/deleteAcme.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME_NOT_FOUND,
  ACME_PATH,
  answersAcmeAndGlobex,
} from '@/test/jobApplications.ts';
import {
  acceptsLogout,
  answerAccessTokenRefusal,
  answerProblem,
  REFRESH_REFUSAL,
} from '@/test/logIn.ts';
import { deleteRecruiterNote } from '@/test/noteChanges.ts';
import {
  answersNotes,
  getNote,
  getNoteItems,
  INTERVIEW_NOTE,
  NOTE_NOT_FOUND,
  NOTE_PATH,
  NOTES_PATH,
  RECRUITER_NOTE,
} from '@/test/notes.ts';
import { OTHER_USER_TOKEN, SAME_USER_LOGIN_TOKEN } from '@/test/otherUser.ts';
import type { renderRoute } from '@/test/renderRoute.tsx';
import { expectNoToast, expectOnlyToast } from '@/test/toasts.ts';
import {
  LOGGED_OUT_MESSAGE,
  OTHER_USER_MESSAGE,
  renderWithHeldChecks,
} from '@/test/userChecks.ts';
import { showHeaderControls } from '@/test/viewport.ts';

beforeEach(showHeaderControls);

type RenderRouteOptions = Parameters<typeof renderRoute>[0];
type Screen = Awaited<ReturnType<typeof renderRoute>>;

const noteDelete = {
  action: 'deleting a Note',
  start: deleteRecruiterNote,
  answer: answerDeleted,
  message: 'Note deleted',
};
const noteFlag = {
  action: 'flagging a Note',
  start: async (screen: Screen) => {
    await getNote({ screen, content: RECRUITER_NOTE.content })
      .getByRole('button', { name: 'Mark as important', exact: true })
      .click();
  },
  answer: answerServerError,
  message: "Couldn't update the note. Try again.",
};
const noteAdd = {
  action: 'adding a Note',
  start: async (screen: Screen) => {
    await getNewNoteBox(screen).fill(INTERVIEW_NOTE.content);
    await screen.getByRole('button', { name: 'Add note' }).click();
  },
  answer: () => HttpResponse.json(INTERVIEW_NOTE, { status: 201 }),
  message: 'Note added',
};
const actions = [noteDelete, noteFlag, noteAdd];

function getNewNoteBox(screen: Screen) {
  return screen.getByRole('textbox', { name: 'New note' });
}

function answersNoteChanges(answer: () => Response | Promise<Response>) {
  return [
    http.post(NOTES_PATH, async ({ response }) =>
      response.untyped(await answer()),
    ),
    http.put(NOTE_PATH, async ({ response }) =>
      response.untyped(await answer()),
    ),
    http.delete(NOTE_PATH, async ({ response }) =>
      response.untyped(await answer()),
    ),
  ];
}

async function renderNotes({
  handlers,
  checkAnswers,
}: Parameters<typeof renderWithHeldChecks>[0] & {
  handlers: NonNullable<RenderRouteOptions['handlers']>;
}) {
  const rendered = await renderWithHeldChecks({
    url: ACME_PATH,
    checkAnswers,
    handlers: [
      ...handlers,
      answersAcmeAndGlobex,
      answersNotes([RECRUITER_NOTE]),
    ],
  });
  await expect.element(getNoteItems(rendered.screen).first()).toBeVisible();
  return rendered;
}

// Starts the action, whose request stays unanswered until `answerChange()`.
async function renderNoteBeingChanged({
  start,
  answer,
  checkAnswers,
}: {
  start: (screen: Screen) => Promise<void>;
  answer: () => Response;
  checkAnswers?: Record<string, () => Response>;
}) {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let requestCount = 0;
  async function answerOnceAllowed() {
    requestCount += 1;
    await answerAllowed;
    return answer();
  }
  const rendered = await renderNotes({
    checkAnswers,
    handlers: [...answersNoteChanges(answerOnceAllowed), acceptsLogout],
  });
  await start(rendered.screen);
  await expect.poll(() => requestCount).toBe(1);
  return { ...rendered, answerChange: allowAnswer };
}

async function expectLoginPage(screen: Screen) {
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
}

it.for([
  { ...noteDelete, answered: 'succeeds' },
  {
    ...noteDelete,
    answered: 'gets no answer',
    answer: () => HttpResponse.error(),
  },
  {
    ...noteDelete,
    answered: 'finds it gone',
    answer: () => answerProblem(NOTE_NOT_FOUND),
  },
  {
    ...noteFlag,
    answered: 'gets no answer',
    answer: () => HttpResponse.error(),
  },
])(
  'shows no toast on the login page when $action $answered after "Log out"',
  async (change) => {
    const { screen, answerChange } = await renderNoteBeingChanged(change);
    await screen.getByRole('button', { name: 'Log out' }).click();
    await expectLoginPage(screen);

    answerChange();

    await expectNoToast(screen);
  },
);

it.for(actions)(
  'says only that the session expired when the request for $action finds it expired',
  async ({ start }) => {
    let isExpired = false;
    function refuseToken() {
      isExpired = true;
      return answerAccessTokenRefusal();
    }
    const { screen } = await renderNotes({
      handlers: [
        ...answersNoteChanges(refuseToken),
        http.post('/api/auth/web/refresh', ({ response }) =>
          isExpired
            ? response.untyped(answerProblem(REFRESH_REFUSAL))
            : undefined,
        ),
      ],
    });

    await start(screen);

    await expectLoginPage(screen);
    await expectOnlyToast({
      screen,
      message: 'Your session expired. Log in again.',
    });
  },
);

it.for(actions)(
  'says only that the User was logged out when that happens in another tab while $action',
  async (change) => {
    const { screen, otherTab, answerChange } =
      await renderNoteBeingChanged(change);
    await otherTab.logOut();
    await expectLoginPage(screen);

    answerChange();

    await expectOnlyToast({ screen, message: LOGGED_OUT_MESSAGE });
  },
);

it.for(actions)(
  'says only who logged in when another User did in another tab while $action',
  async (change) => {
    const { screen, checks, logInElsewhere, answerChange } =
      await renderNoteBeingChanged(change);
    await logInElsewhere(OTHER_USER_TOKEN);
    checks.answerCheck(OTHER_USER_TOKEN);
    await expectOnlyToast({ screen, message: OTHER_USER_MESSAGE });

    answerChange();

    await expectOnlyToast({ screen, message: OTHER_USER_MESSAGE });
  },
);

it.for(actions)(
  'waits with the toast about $action until the tab knows the same User logged in in another one',
  async ({ message, ...change }) => {
    const { screen, checks, logInElsewhere, answerChange } =
      await renderNoteBeingChanged(change);
    await logInElsewhere(SAME_USER_LOGIN_TOKEN);
    answerChange();
    await expectNoToast(screen);

    checks.answerCheck(SAME_USER_LOGIN_TOKEN);

    await expectOnlyToast({ screen, message });
  },
);

it('shows no toast when the tab cannot tell who logged in in another one while deleting a Note', async () => {
  const { screen, checks, logInElsewhere, answerChange } =
    await renderNoteBeingChanged({
      ...noteDelete,
      checkAnswers: { [OTHER_USER_TOKEN]: answerServerError },
    });
  await logInElsewhere(OTHER_USER_TOKEN);
  answerChange();
  await expectNoToast(screen);

  checks.answerCheck(OTHER_USER_TOKEN);

  await expectNoToast(screen);
});

it('clears the box for the next Note before the tab knows who logged in in another one', async () => {
  const { screen, checks, logInElsewhere, answerChange } =
    await renderNoteBeingChanged(noteAdd);
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);

  answerChange();

  await expect.element(getNewNoteBox(screen)).toHaveValue('');
  await expect.element(getNewNoteBox(screen)).toBeEnabled();
  await expectNoToast(screen);
  // Answered here, as the clean-up would let its toast reach the next test.
  checks.answerCheck(SAME_USER_LOGIN_TOKEN);
  await expectOnlyToast({ screen, message: noteAdd.message });
});

it('waits to say the Job Application of a new Note is gone until the tab knows the same User logged in in another one', async () => {
  const { screen, checks, logInElsewhere, answerChange } =
    await renderNoteBeingChanged({
      ...noteAdd,
      answer: () => answerProblem(ACME_NOT_FOUND),
    });
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);
  answerChange();
  await expectNoToast(screen);

  checks.answerCheck(SAME_USER_LOGIN_TOKEN);

  await expectOnlyToast({
    screen,
    message: "Couldn't find that job application. It may have been deleted.",
  });
  expect(screen.router.state.location.href).toBe('/');
});

it('says only who logged in when a new Note finds its Job Application gone after another User logged in in another tab', async () => {
  const { screen, checks, logInElsewhere, answerChange } =
    await renderNoteBeingChanged({
      ...noteAdd,
      answer: () => answerProblem(ACME_NOT_FOUND),
    });
  await logInElsewhere(OTHER_USER_TOKEN);
  answerChange();
  await expectNoToast(screen);

  checks.answerCheck(OTHER_USER_TOKEN);

  await expectOnlyToast({ screen, message: OTHER_USER_MESSAGE });
});

it('says only that the delete failed when the flag of the same Note failed before it, while the tab did not know who logged in', async () => {
  const flagAnswer = holdsAnswer();
  const deleteAnswer = holdsAnswer();
  const { screen, api, checks, logInElsewhere } = await renderNotes({
    handlers: [
      http.put(NOTE_PATH, async ({ response }) => {
        await flagAnswer.answerAllowed;
        return response.untyped(answerServerError());
      }),
      http.delete(NOTE_PATH, async ({ response }) => {
        await deleteAnswer.answerAllowed;
        return response.untyped(answerServerError());
      }),
    ],
  });
  await noteFlag.start(screen);
  await noteDelete.start(screen);
  // Both sent: one still on its way would wait for the check itself.
  await expect
    .poll(() => api.getRequests().map(({ request }) => request.split(' ')[0]))
    .toEqual(expect.arrayContaining(['PUT', 'DELETE']));
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);
  flagAnswer.allowAnswer();
  await expectNoToast(screen);
  deleteAnswer.allowAnswer();
  await expectNoToast(screen);

  checks.answerCheck(SAME_USER_LOGIN_TOKEN);

  await expectOnlyToast({
    screen,
    message: "Couldn't delete the note. Try again.",
  });
});

it('says only that the Note was deleted when its flag had failed and the delete came before the tab knew who logged in', async () => {
  const flagAnswer = holdsAnswer();
  const { screen, api, checks, logInElsewhere } = await renderNotes({
    handlers: [
      http.put(NOTE_PATH, async ({ response }) => {
        await flagAnswer.answerAllowed;
        return response.untyped(answerServerError());
      }),
      http.delete(NOTE_PATH, ({ response }) =>
        response.untyped(answerDeleted()),
      ),
    ],
  });
  await noteFlag.start(screen);
  // Sent: one still on its way would wait for the check itself.
  await expect
    .poll(() => api.getRequests().map(({ request }) => request.split(' ')[0]))
    .toContain('PUT');
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);
  flagAnswer.allowAnswer();
  await expectNoToast(screen);
  await noteDelete.start(screen);
  await expectNoToast(screen);

  checks.answerCheck(SAME_USER_LOGIN_TOKEN);

  await expectOnlyToast({ screen, message: noteDelete.message });
});
