import { HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';

import { holdClosing } from '@/test/animations.ts';
import { clickAtOnce } from '@/test/clickAtOnce.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_NOT_FOUND,
  ACME_PATH,
  answersAcmeAndGlobex,
  GLOBEX,
  GLOBEX_PATH,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import {
  answerAccessTokenRefusal,
  answerProblem,
  refusesLaterRefreshes,
} from '@/test/logIn.ts';
import { expectStaysOpen, getDiscardConfirmation } from '@/test/modals.ts';
import {
  answersNotes,
  getNoteItems,
  INTERVIEW_NOTE,
  NOTE_NOT_FOUND,
  NOTE_PATH,
  NOTES_PATH,
  RECRUITER_NOTE,
} from '@/test/notes.ts';
import {
  OTHER_USER,
  OTHER_USER_TOKEN,
  SAME_USER_LOGIN_TOKEN,
} from '@/test/otherUser.ts';
import type { renderRoute } from '@/test/renderRoute.tsx';
import { switchBackToTab } from '@/test/tabFocus.ts';
import { delayTimers } from '@/test/timerDelays.ts';
import { expectNoToast, expectOnlyToast, getToasts } from '@/test/toasts.ts';
import {
  getSignedInAs,
  LOGGED_OUT_MESSAGE,
  OTHER_USER_MESSAGE,
  renderWithHeldChecks,
} from '@/test/userChecks.ts';
import { setViewport, showHeaderControls } from '@/test/viewport.ts';

beforeEach(showHeaderControls);

type Screen = Awaited<ReturnType<typeof renderRoute>>;
type Handlers = NonNullable<Parameters<typeof renderRoute>[0]['handlers']>;

const NOT_FOUND_MESSAGE =
  "Couldn't find that job application. It may have been deleted.";
const EXPIRED_MESSAGE = 'Your session expired. Log in again.';
// Long enough for a toast to be raised, and shorter than a late timer.
const RAISE_TOAST_MS = 80;
const PHONE_WIDTH = 375;

const edit = {
  action: 'editing a Job Application',
  url: ACME_PATH,
  opener: 'Edit',
  title: 'Edit job application',
  submit: 'Save changes',
  fillIn: (modal: Locator) =>
    modal.getByRole('textbox', { name: 'Company' }).fill('Acme Corp'),
  answer: () => HttpResponse.json(ACME),
  message: 'Saved changes to Backend Developer at Acme',
};
const creation = {
  action: 'creating a Job Application',
  url: '/',
  opener: 'New job application',
  title: 'New job application',
  submit: 'Add job application',
  fillIn: async (modal: Locator) => {
    await modal.getByRole('textbox', { name: 'Company' }).fill('Acme');
    await modal.getByRole('textbox', { name: 'Position' }).fill('Developer');
  },
  answer: () => HttpResponse.json(ACME, { status: 201 }),
  message: 'Added Backend Developer at Acme',
};
const noteEdit = {
  action: 'editing a Note',
  url: ACME_PATH,
  opener: 'Edit note',
  title: 'Edit note',
  submit: 'Save changes',
  fillIn: (modal: Locator) =>
    modal.getByRole('textbox', { name: 'Note' }).fill('Call back on Monday'),
  answer: () => HttpResponse.json(RECRUITER_NOTE),
  message: 'Note saved',
};
const saves = [edit, creation, noteEdit];
type Save = Omit<(typeof saves)[number], 'answer'> & {
  answer: () => Response | Promise<Response>;
};

const findsJobApplicationGone = {
  answered: 'finds the Job Application gone',
  answer: () => answerProblem(ACME_NOT_FOUND),
  message: NOT_FOUND_MESSAGE,
};

// Opens the modal, fills it in and saves; `answerSave()` lets the answer in.
async function renderBeingSaved({
  save,
  handlers = [],
  checkAnswers,
  beforeOpening,
}: {
  save: Save;
  handlers?: Handlers;
  checkAnswers?: Record<string, () => Response>;
  beforeOpening?: (screen: Screen) => Promise<void>;
}) {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let saveCount = 0;
  async function answerOnceAllowed() {
    saveCount += 1;
    await answerAllowed;
    return save.answer();
  }
  const rendered = await renderWithHeldChecks({
    url: save.url,
    checkAnswers,
    handlers: [
      ...handlers,
      http.post('/api/job-applications', async ({ response }) =>
        response.untyped(await answerOnceAllowed()),
      ),
      http.put('/api/job-applications/{id}', async ({ response }) =>
        response.untyped(await answerOnceAllowed()),
      ),
      http.put(NOTE_PATH, async ({ response }) =>
        response.untyped(await answerOnceAllowed()),
      ),
      answersAcmeAndGlobex,
      answersNotes([RECRUITER_NOTE]),
    ],
  });
  const { screen } = rendered;
  await beforeOpening?.(screen);
  const opener = getOpener({ screen, save });
  await opener.click();
  const modal = screen.getByRole('dialog', { name: save.title });
  await save.fillIn(modal);
  await modal.getByRole('button', { name: save.submit }).click();
  await expect.poll(() => saveCount).toBe(1);
  return { ...rendered, opener, modal, answerSave: allowAnswer };
}

// Holds the answer the page of a new Job Application needs before it opens.
function holdsDetail() {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let requestCount = 0;
  const handler = http.get('/api/job-applications/{id}', async () => {
    requestCount += 1;
    await answerAllowed;
    return undefined;
  });
  return { handler, allowAnswer, getRequestCount: () => requestCount };
}

function getOpener({ screen, save }: { screen: Screen; save: Save }) {
  return screen.getByRole('button', { name: save.opener, exact: true });
}

// The save has been answered, and its modal is held animating out.
async function renderClosing(options: Parameters<typeof renderBeingSaved>[0]) {
  const rendered = await renderBeingSaved(options);
  const { expectClosingHeld, finishClosing } = await holdClosing(
    rendered.modal,
  );
  rendered.answerSave();
  await expectClosingHeld();
  return { ...rendered, finishClosing };
}

// Created, and closed while the tab doesn't know who logged in, with the form
// open again before it does.
async function renderSecondForm(save: Save = creation) {
  const rendered = await renderClosing({ save });
  await rendered.logInElsewhere(SAME_USER_LOGIN_TOKEN);
  rendered.finishClosing();
  await expect.element(rendered.modal).not.toBeInTheDocument();
  await rendered.opener.click();
  await expect.element(rendered.modal).toBeVisible();
  return rendered;
}

async function expectLoginPage(screen: Screen) {
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
}

// First: leaving takes long enough for the logout only while the list page's
// code hasn't been loaded yet.
it('says only that the User was logged out when another tab logs out as the page leaves after a new Note found its Job Application gone', async () => {
  const { screen, otherTab } = await renderWithHeldChecks({
    url: ACME_PATH,
    handlers: [
      http.post(NOTES_PATH, ({ response }) =>
        response(404).json(ACME_NOT_FOUND, {
          headers: { 'Content-Type': 'application/problem+json' },
        }),
      ),
      answersAcmeAndGlobex,
      answersNotes([RECRUITER_NOTE]),
    ],
  });
  screen.router.subscribe('onBeforeNavigate', ({ toLocation }) => {
    if (toLocation.pathname === '/') {
      void otherTab.logOut();
    }
  });

  await screen
    .getByRole('textbox', { name: 'New note' })
    .fill(INTERVIEW_NOTE.content);
  await screen.getByRole('button', { name: 'Add note' }).click();

  await expectOnlyToast({ screen, message: LOGGED_OUT_MESSAGE });
  await expectLoginPage(screen);
});

it.for([
  { ...edit, answered: 'succeeds' },
  { ...edit, ...findsJobApplicationGone },
  { ...creation, answered: 'succeeds' },
  { ...noteEdit, answered: 'succeeds' },
  {
    ...noteEdit,
    answered: 'finds the Note gone',
    answer: () => answerProblem(NOTE_NOT_FOUND),
  },
])(
  'says only that the User was logged out when $action $answered and another tab logs out while the modal closes',
  async (save) => {
    const { screen, otherTab, finishClosing } = await renderClosing({ save });

    await otherTab.logOut();
    finishClosing();

    await expectOnlyToast({ screen, message: LOGGED_OUT_MESSAGE });
    await expectLoginPage(screen);
  },
);

it.for([edit, creation])(
  'says only who logged in when another User logs in in another tab while the modal closes after $action',
  async (save) => {
    const { screen, checks, logInElsewhere, finishClosing } =
      await renderClosing({ save });

    await logInElsewhere(OTHER_USER_TOKEN);
    checks.answerCheck(OTHER_USER_TOKEN);
    await expect
      .element(getSignedInAs({ screen, email: OTHER_USER.email }))
      .toBeVisible();
    finishClosing();

    await expectOnlyToast({ screen, message: OTHER_USER_MESSAGE });
    expect(screen.router.state.location.href).toBe('/');
  },
);

it('shows no toast about an edit when "Log out", pressed before its modal opened, is answered while the modal closes', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const { screen, finishClosing } = await renderClosing({
    save: edit,
    handlers: [
      http.post('/api/auth/web/logout', async ({ response }) => {
        await answerAllowed;
        return response(204).empty();
      }),
    ],
    beforeOpening: async (screen) => {
      await screen.getByRole('button', { name: 'Log out' }).click();
    },
  });

  allowAnswer();
  await expectLoginPage(screen);
  finishClosing();

  await expectNoToast(screen);
});

it('says only that the session expired when it does while the modal closes after an edit', async () => {
  let hasExpired = false;
  const refreshes = refusesLaterRefreshes();
  const { screen, finishClosing } = await renderClosing({
    save: edit,
    handlers: [
      refreshes,
      http.get('/api/job-applications/{id}', ({ response }) =>
        hasExpired ? response.untyped(answerAccessTokenRefusal()) : undefined,
      ),
    ],
  });

  hasExpired = true;
  switchBackToTab();
  await expectLoginPage(screen);
  finishClosing();

  await expectOnlyToast({ screen, message: EXPIRED_MESSAGE });
});

it('says only that the User was logged out when another tab logs out while the page of a new Job Application loads', async () => {
  const detail = holdsDetail();
  const { screen, otherTab, answerSave } = await renderBeingSaved({
    save: creation,
    handlers: [detail.handler],
  });
  answerSave();
  await expect.poll(detail.getRequestCount).toBe(1);

  await otherTab.logOut();
  await expectLoginPage(screen);
  detail.allowAnswer();

  await expectOnlyToast({ screen, message: LOGGED_OUT_MESSAGE });
});

it('leaves at once when a reload of the Notes finds the Job Application gone, and says so once the tab knows the same User logged in in another one', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let isGone = false;
  let reloadCount = 0;
  const { screen, checks, logInElsewhere } = await renderWithHeldChecks({
    url: ACME_PATH,
    handlers: [
      http.get(NOTES_PATH, async ({ response }) => {
        if (!isGone) {
          return undefined;
        }
        reloadCount += 1;
        await answerAllowed;
        return response.untyped(answerProblem(ACME_NOT_FOUND));
      }),
      answersAcmeAndGlobex,
      answersNotes([RECRUITER_NOTE]),
    ],
  });
  await expect.element(getNoteItems(screen).first()).toBeVisible();
  isGone = true;
  switchBackToTab();
  await expect.poll(() => reloadCount).toBe(1);
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);

  allowAnswer();

  await expect.poll(() => screen.router.state.location.href).toBe('/');
  await expectNoToast(screen);
  checks.answerCheck(SAME_USER_LOGIN_TOKEN);
  await expectOnlyToast({ screen, message: NOT_FOUND_MESSAGE });
});

it.for(saves)(
  'keeps the modal open and loading after $action until the tab knows the same User logged in in another one',
  async (save) => {
    const { screen, checks, logInElsewhere, modal, answerSave } =
      await renderBeingSaved({ save });
    await logInElsewhere(SAME_USER_LOGIN_TOKEN);

    answerSave();

    await expectStaysOpen(modal);
    await expect
      .element(modal.getByRole('button', { name: save.submit }))
      .toHaveAttribute('aria-busy', 'true');
    checks.answerCheck(SAME_USER_LOGIN_TOKEN);
    await expectOnlyToast({ screen, message: save.message });
    await expect.element(modal).not.toBeInTheDocument();
  },
);

it.for(saves)(
  'says only who logged in when another User did in another tab before the answer to $action',
  async (save) => {
    const { screen, checks, logInElsewhere, modal, answerSave } =
      await renderBeingSaved({ save });
    await logInElsewhere(OTHER_USER_TOKEN);
    answerSave();
    await expectStaysOpen(modal);

    checks.answerCheck(OTHER_USER_TOKEN);

    await expectOnlyToast({ screen, message: OTHER_USER_MESSAGE });
    expect(screen.router.state.location.href).toBe('/');
    await expect.element(modal).not.toBeInTheDocument();
  },
);

it('opens the page of a new Job Application when Enter is pressed again while its modal closes', async () => {
  const { screen, opener, finishClosing } = await renderClosing({
    save: creation,
  });
  await expect.element(opener).toHaveFocus();

  await userEvent.keyboard('{Enter}');
  finishClosing();

  await expectOnlyToast({ screen, message: creation.message });
  expect(screen.router.state.location.href).toBe(ACME_PATH);
});

it('opens the page of a new Job Application when the filters were opened while its modal closed', async () => {
  const { screen, finishClosing } = await renderClosing({ save: creation });

  // The closing modal still covers the button, so a real click can't reach it.
  clickAtOnce(screen.getByRole('button', { name: 'More filters' }));
  await expect
    .element(screen.getByRole('dialog', { name: 'Filters' }))
    .toBeVisible();
  finishClosing();

  await expectOnlyToast({ screen, message: creation.message });
  expect(screen.router.state.location.href).toBe(ACME_PATH);
});

it('shows the error of a failed edit at once, while the tab does not know who logged in in another one', async () => {
  const { logInElsewhere, modal, answerSave } = await renderBeingSaved({
    save: {
      ...edit,
      answer: () => HttpResponse.json(SERVER_ERROR, { status: 500 }),
    },
  });
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);

  answerSave();

  await expect
    .element(modal.getByRole('alert'))
    .toMatchTextContent("Couldn't save the job application. Try again.");
});

it('closes an unchanged edit at once, while the tab does not know who logged in in another one', async () => {
  const { screen, logInElsewhere } = await renderWithHeldChecks({
    url: ACME_PATH,
    handlers: [answersAcmeAndGlobex, answersNotes([RECRUITER_NOTE])],
  });
  await getOpener({ screen, save: edit }).click();
  const modal = screen.getByRole('dialog', { name: edit.title });
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);

  await modal.getByRole('button', { name: edit.submit }).click();

  await expect.element(modal).not.toBeInTheDocument();
});

it('shows no toast about an edit when the tab cannot find out who logged in in another one', async () => {
  const { screen, checks, logInElsewhere, finishClosing } = await renderClosing(
    {
      save: edit,
      checkAnswers: {
        [OTHER_USER_TOKEN]: () =>
          HttpResponse.json(SERVER_ERROR, { status: 500 }),
      },
    },
  );

  await logInElsewhere(OTHER_USER_TOKEN);
  checks.answerCheck(OTHER_USER_TOKEN);
  await expect.poll(() => screen.router.state.location.href).toBe('/');
  finishClosing();

  await expectNoToast(screen);
});

it.for([edit, creation])(
  'opens the modal again after $action, while the tab does not know who logged in in another one',
  async (save) => {
    const { logInElsewhere, opener, modal, finishClosing } =
      await renderClosing({ save });
    await logInElsewhere(SAME_USER_LOGIN_TOKEN);
    finishClosing();
    await expect.element(modal).not.toBeInTheDocument();

    await opener.click();

    await expectStaysOpen(modal);
  },
);

it('opens no second form while the page of a new Job Application loads', async () => {
  const detail = holdsDetail();
  const { screen, opener, modal, answerSave } = await renderBeingSaved({
    save: creation,
    handlers: [detail.handler],
  });
  answerSave();
  await expect.poll(detail.getRequestCount).toBe(1);

  await opener.click();

  await expect.element(modal).not.toBeInTheDocument();
  detail.allowAnswer();
  await expectOnlyToast({ screen, message: creation.message });
});

it.for([
  { form: 'an unchanged', company: '', isDirty: false },
  { form: 'a half-filled', company: 'Globex', isDirty: true },
])(
  'keeps $form second form open when the first save goes on, and says it was added once the form has closed',
  async ({ company, isDirty }) => {
    const { screen, checks, modal } = await renderSecondForm();
    const companyField = modal.getByRole('textbox', { name: 'Company' });
    await companyField.fill(company);

    checks.answerCheck(SAME_USER_LOGIN_TOKEN);

    await expectStaysOpen(modal);
    await expect.element(companyField).toHaveValue(company);
    expect(getDiscardConfirmation(screen).query()).toBeNull();
    await modal.getByRole('button', { name: 'Cancel' }).click();
    if (isDirty) {
      await getDiscardConfirmation(screen)
        .getByRole('button', { name: 'Discard', exact: true })
        .click();
    }
    await expectOnlyToast({ screen, message: creation.message });
    expect(screen.router.state.location.href).toBe('/');
  },
);

it('opens the page of the second Job Application, with both toasts, when the first save goes on while the second is being saved', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let saveCount = 0;
  const { screen, checks, modal } = await renderSecondForm({
    ...creation,
    answer: async () => {
      saveCount += 1;
      if (saveCount === 1) {
        return creation.answer();
      }
      await answerAllowed;
      return HttpResponse.json(GLOBEX, { status: 201 });
    },
  });
  await creation.fillIn(modal);
  await modal.getByRole('button', { name: creation.submit }).click();
  checks.answerCheck(SAME_USER_LOGIN_TOKEN);
  await expect.poll(() => saveCount).toBe(2);
  await expectStaysOpen(modal);

  allowAnswer();

  await expect
    .element(
      getToasts(screen).filter({
        hasText: 'Added Backend Developer at Globex',
      }),
    )
    .toBeVisible();
  await expect
    .element(getToasts(screen).filter({ hasText: creation.message }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe(GLOBEX_PATH);
});

it('opens the form again when the User went to another view of the list while the page of a new Job Application loaded', async () => {
  const detail = holdsDetail();
  const { screen, opener, modal, answerSave } = await renderBeingSaved({
    save: creation,
    handlers: [detail.handler],
  });
  answerSave();
  await expect.poll(detail.getRequestCount).toBe(1);

  await screen.getByRole('button', { name: 'Sort ascending' }).click();
  await expectOnlyToast({ screen, message: creation.message });
  await opener.click();

  await expectStaysOpen(modal);
});

it('says only that the User was logged out when another tab logs out before "Log out" gets no answer', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let logoutCount = 0;
  const { screen, otherTab } = await renderWithHeldChecks({
    handlers: [
      http.post('/api/auth/web/logout', async () => {
        logoutCount += 1;
        await answerAllowed;
        return HttpResponse.error();
      }),
    ],
  });
  await screen.getByRole('button', { name: 'Log out' }).click();
  await expect.poll(() => logoutCount).toBe(1);

  await otherTab.logOut();
  await expectLoginPage(screen);
  allowAnswer();

  await expectOnlyToast({ screen, message: LOGGED_OUT_MESSAGE });
});

it('closes the menu at once when "Log out" fails, and says so once the tab knows the same User logged in in another one', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let logoutCount = 0;
  const { screen, checks, logInElsewhere } = await renderWithHeldChecks({
    handlers: [
      http.post('/api/auth/web/logout', async () => {
        logoutCount += 1;
        await answerAllowed;
        return HttpResponse.error();
      }),
    ],
  });
  await setViewport({ width: PHONE_WIDTH });
  await screen.getByRole('button', { name: 'Open menu' }).click();
  const menu = screen.getByRole('dialog', { name: 'Menu' });
  await menu.getByRole('button', { name: 'Log out' }).click();
  await expect.poll(() => logoutCount).toBe(1);
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);

  allowAnswer();

  await expect.element(menu).not.toBeInTheDocument();
  await expectNoToast(screen);
  checks.answerCheck(SAME_USER_LOGIN_TOKEN);
  await expectOnlyToast({ screen, message: "Couldn't log out. Try again." });
});

it('takes off a toast raised right before another tab logs out', async () => {
  const { screen, otherTab, finishClosing } = await renderClosing({
    save: noteEdit,
  });
  delayTimers();
  finishClosing();
  await new Promise((resolve) => {
    window.setTimeout(resolve, RAISE_TOAST_MS);
  });

  await otherTab.logOut();

  await expectOnlyToast({ screen, message: LOGGED_OUT_MESSAGE });
});
