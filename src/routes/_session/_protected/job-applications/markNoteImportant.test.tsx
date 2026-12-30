import { HttpResponse } from 'msw';
import { expect, it, onTestFinished } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import type { components } from '@/shared/api/schema.d.ts';
import { holdAnimationsAt, recordAnimations } from '@/test/animations.ts';
import { waitTwoFrames } from '@/test/frames.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  GLOBEX,
  GLOBEX_PATH,
  LIST_HEADING,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import { answerProblem } from '@/test/logIn.ts';
import { deleteRecruiterNote, fakesAcmeGone } from '@/test/noteChanges.ts';
import {
  getNote,
  getNoteItems,
  INTERVIEW_NOTE,
  NOTE_NOT_FOUND,
  NOTE_PATH,
  NOTES_PATH,
  RECRUITER_NOTE,
} from '@/test/notes.ts';
import { renderAcmeNotes } from '@/test/renderAcmeNotes.ts';
import type { renderRoute } from '@/test/renderRoute.tsx';
import { switchBackToTab } from '@/test/tabFocus.ts';
import { expectNoToast, getToasts } from '@/test/toasts.ts';
import { waitOutTooltipDelay } from '@/test/tooltips.ts';
import { setViewport } from '@/test/viewport.ts';

type Note = components['schemas']['NoteResponse'];
type Screen = Awaited<ReturnType<typeof renderRoute>>;

const ANSWER_SETTLE_MS = 200;
const FAILED_MESSAGE = "Couldn't update the note. Try again.";

const FLAGGED_NOTE = {
  ...RECRUITER_NOTE,
  important: true,
  updatedAt: '2026-12-10T08:05:00.654321Z',
} satisfies Note;

function getRecruiterNote(screen: Screen) {
  return getNote({ screen, content: RECRUITER_NOTE.content });
}

function getFlagButton(note: ReturnType<typeof getNote>) {
  return note.getByRole('button', { name: 'Mark as important', exact: true });
}

function getUnflagButton(note: ReturnType<typeof getNote>) {
  return note.getByRole('button', {
    name: 'Unmark as important',
    exact: true,
  });
}

// By keyboard, so the button shows its outline and its tooltip.
async function focusFlagButton(note: ReturnType<typeof getNote>) {
  note.getByRole('button', { name: 'Edit note' }).element().focus();
  await userEvent.tab({ shift: true });
  await expect.element(getFlagButton(note)).toHaveFocus();
}

// The badge and the button, which always change together.
async function expectImportant(note: ReturnType<typeof getNote>) {
  await expect.element(getUnflagButton(note)).toBeVisible();
  await expect
    .element(note.getByText('Important', { exact: true }))
    .toBeVisible();
}

async function expectNotImportant(note: ReturnType<typeof getNote>) {
  await expect.element(getFlagButton(note)).toBeVisible();
  // It fades out before it goes.
  await expect
    .element(note.getByText('Important', { exact: true }))
    .not.toBeInTheDocument();
}

const UNFLAGGED_NOTE = { ...INTERVIEW_NOTE, important: false } satisfies Note;

async function goBackToList(screen: Screen) {
  await screen.getByRole('link', { name: 'Back to the list' }).click();
  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
}

function holdsFlagAnswer(answer: () => Response) {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let requestCount = 0;
  const handler = http.put(NOTE_PATH, async ({ response }) => {
    requestCount += 1;
    await answerAllowed;
    return response.untyped(answer());
  });
  return { handler, allowAnswer, getRequestCount: () => requestCount };
}

// Saves each flag at once, or once allowed after `holdNextAnswer`.
function savesFlags() {
  const sentFlags: boolean[] = [];
  let answerAllowed = Promise.resolve();
  const handler = http.put(NOTE_PATH, async ({ request, response }) => {
    const isImportant = (await request.json()).important === true;
    sentFlags.push(isImportant);
    await answerAllowed;
    return response(200).json({ ...FLAGGED_NOTE, important: isImportant });
  });
  function holdNextAnswer() {
    const held = holdsAnswer();
    answerAllowed = held.answerAllowed;
    return held.allowAnswer;
  }
  return { handler, sentFlags, holdNextAnswer };
}

it('marks a Note important before the API answers, sending its text unchanged, and shows no toast', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const requests: unknown[] = [];
  const screen = await renderAcmeNotes({
    handlers: [
      http.put(NOTE_PATH, async ({ params, request, response }) => {
        requests.push({ noteId: params.noteId, body: await request.json() });
        await answerAllowed;
        return response(200).json(FLAGGED_NOTE);
      }),
    ],
  });
  const note = getRecruiterNote(screen);
  await expectNotImportant(note);

  await getFlagButton(note).click();

  await expectImportant(note);
  await expect
    .poll(() => requests)
    .toEqual([
      {
        noteId: RECRUITER_NOTE.id,
        body: { content: RECRUITER_NOTE.content, important: true },
      },
    ]);

  allowAnswer();

  await expectNoToast(screen);
  await expectImportant(note);
});

it('marks an important Note as not important', async () => {
  const bodies: unknown[] = [];
  const screen = await renderAcmeNotes({
    handlers: [
      http.put(NOTE_PATH, async ({ request, response }) => {
        bodies.push(await request.json());
        return response(200).json(UNFLAGGED_NOTE);
      }),
    ],
  });
  const note = getNote({ screen, content: INTERVIEW_NOTE.content });

  await getUnflagButton(note).click();

  await expectNotImportant(note);
  await expect
    .poll(() => bodies)
    .toEqual([{ content: INTERVIEW_NOTE.content, important: false }]);
  await expectNoToast(screen);
  await expectNotImportant(note);
});

it('disables the button, with a spinner, while the flag is saving, and Tab carries on from there', async () => {
  const { handler, allowAnswer, getRequestCount } = holdsFlagAnswer(() =>
    HttpResponse.json(FLAGGED_NOTE),
  );
  const screen = await renderAcmeNotes({ handlers: [handler] });
  const note = getRecruiterNote(screen);
  await getFlagButton(note).click();
  await expectImportant(note);

  await expect.element(getUnflagButton(note)).toBeDisabled();
  await expect
    .element(getUnflagButton(note))
    .toHaveAttribute('aria-busy', 'true');
  await userEvent.keyboard('{Enter}');
  await new Promise((resolve) => setTimeout(resolve, ANSWER_SETTLE_MS));
  expect(getRequestCount()).toBe(1);

  allowAnswer();

  await expect.element(getUnflagButton(note)).toBeEnabled();
  await userEvent.keyboard('{Tab}');
  await expect
    .element(note.getByRole('button', { name: 'Edit note' }))
    .toHaveFocus();
});

it('marks and unmarks a Note with Space pressed twice, showing no tooltip again', async () => {
  const { handler, sentFlags, holdNextAnswer } = savesFlags();
  const screen = await renderAcmeNotes({ handlers: [handler] });
  const note = getRecruiterNote(screen);
  await focusFlagButton(note);
  const allowAnswer = holdNextAnswer();

  await userEvent.keyboard(' ');
  await expect.poll(() => document.activeElement).toBe(document.body);
  allowAnswer();

  await expect.element(getUnflagButton(note)).toHaveFocus();
  await expect
    .element(getUnflagButton(note))
    .not.toHaveStyle({ outlineStyle: 'none' });
  await waitOutTooltipDelay();
  // The tooltip is aria-hidden, so it is found by its text.
  await expect
    .element(screen.getByText('Unmark as important', { exact: true }))
    .not.toBeInTheDocument();

  await userEvent.keyboard(' ');

  await expectNotImportant(note);
  await expect.element(getFlagButton(note)).toBeEnabled();
  await expect.element(getFlagButton(note)).toHaveFocus();
  expect(sentFlags).toEqual([true, false]);
});

it('shows no tooltip when Space, on a button focused by a click, has finished saving', async () => {
  const { handler, holdNextAnswer } = savesFlags();
  const screen = await renderAcmeNotes({ handlers: [handler] });
  const note = getRecruiterNote(screen);
  await getFlagButton(note).click();
  await expect.element(getUnflagButton(note)).toBeEnabled();
  await expect.element(getUnflagButton(note)).toHaveFocus();
  await getUnflagButton(note).unhover();
  const allowAnswer = holdNextAnswer();
  await userEvent.keyboard(' ');
  await expect.poll(() => document.activeElement).toBe(document.body);

  allowAnswer();

  await expect.element(getFlagButton(note)).toHaveFocus();
  await waitOutTooltipDelay();
  await expect
    .element(screen.getByText('Mark as important', { exact: true }))
    .not.toBeInTheDocument();
});

it('leaves the focus where the User moved it while the flag was saving', async () => {
  const { handler, allowAnswer } = holdsFlagAnswer(() =>
    HttpResponse.json(FLAGGED_NOTE),
  );
  const screen = await renderAcmeNotes({ handlers: [handler] });
  const note = getRecruiterNote(screen);
  await focusFlagButton(note);
  await userEvent.keyboard(' ');
  await expect.element(getUnflagButton(note)).toBeDisabled();
  await userEvent.keyboard('{Tab}');
  const editButton = note.getByRole('button', { name: 'Edit note' });
  await expect.element(editButton).toHaveFocus();

  allowAnswer();

  await expect.element(getUnflagButton(note)).toBeEnabled();
  await waitTwoFrames();
  await expect.element(editButton).toHaveFocus();
});

it('leaves the focus on no element when the User moved it away and then clicked beside every control while the flag was saving', async () => {
  const { handler, allowAnswer } = holdsFlagAnswer(() =>
    HttpResponse.json(FLAGGED_NOTE),
  );
  const screen = await renderAcmeNotes({ handlers: [handler] });
  const note = getRecruiterNote(screen);
  await focusFlagButton(note);
  await userEvent.keyboard(' ');
  await expect.element(getUnflagButton(note)).toBeDisabled();
  await userEvent.keyboard('{Tab}');
  await expect
    .element(note.getByRole('button', { name: 'Edit note' }))
    .toHaveFocus();
  await note.getByText(RECRUITER_NOTE.content).click();

  allowAnswer();

  await expect.element(getUnflagButton(note)).toBeEnabled();
  await waitTwoFrames();
  expect(document.activeElement).toBe(document.body);
});

it('leaves the page where the User scrolled it while the flag was saving', async () => {
  await setViewport({ height: 300 });
  const { handler, allowAnswer } = holdsFlagAnswer(() =>
    HttpResponse.json(FLAGGED_NOTE),
  );
  const screen = await renderAcmeNotes({ handlers: [handler] });
  const note = getRecruiterNote(screen);
  await focusFlagButton(note);
  await userEvent.keyboard(' ');
  await expect.element(getUnflagButton(note)).toBeDisabled();
  window.scrollTo({ top: 0 });
  await waitTwoFrames();
  await expect.element(getUnflagButton(note)).not.toBeInViewport();

  allowAnswer();

  await expect.element(getUnflagButton(note)).toHaveFocus();
  expect(window.scrollY).toBe(0);
});

it('keeps the button disabled when the User leaves the page and comes back while the flag is saving', async () => {
  const { handler, allowAnswer } = holdsFlagAnswer(() =>
    HttpResponse.json(FLAGGED_NOTE),
  );
  const screen = await renderAcmeNotes({ handlers: [handler] });
  await getFlagButton(getRecruiterNote(screen)).click();
  await goBackToList(screen);

  await screen.getByRole('link', { name: /^Acme/ }).click();

  const note = getRecruiterNote(screen);
  await expect.element(getUnflagButton(note)).toBeDisabled();
  allowAnswer();
  await expect.element(getUnflagButton(note)).toBeEnabled();
});

it('shows when the Note was updated once its flag is saved', async () => {
  const screen = await renderAcmeNotes({
    handlers: [
      http.put(NOTE_PATH, ({ response }) => response(200).json(FLAGGED_NOTE)),
    ],
  });
  const note = getRecruiterNote(screen);
  expect(note.getByText(/updated/).all()).toHaveLength(0);

  await getFlagButton(note).click();

  await expect
    .element(note)
    .toMatchTextContent('3 Dec 2026, 11:15 · updated 10 Dec 2026, 10:05');
});

it('keeps the new flag while it is saving when the list reloads with the old one', async () => {
  const { handler, allowAnswer } = holdsFlagAnswer(() =>
    HttpResponse.json(FLAGGED_NOTE),
  );
  let listAnswerCount = 0;
  const screen = await renderAcmeNotes({
    handlers: [
      http.get(NOTES_PATH, ({ response }) => {
        listAnswerCount += 1;
        return response(200).json([RECRUITER_NOTE, INTERVIEW_NOTE]);
      }),
      handler,
    ],
  });
  const note = getRecruiterNote(screen);
  await getFlagButton(note).click();

  switchBackToTab();

  await expect.poll(() => listAnswerCount).toBe(2);
  await new Promise((resolve) => setTimeout(resolve, ANSWER_SETTLE_MS));
  await expectImportant(note);
  allowAnswer();
  await expect.element(note.getByText(/updated/)).toBeVisible();
  await expectImportant(note);
});

it.for([
  {
    failure: 'a server error',
    answer: () => answerProblem(SERVER_ERROR),
    message: FAILED_MESSAGE,
  },
  {
    failure: "a 404 that doesn't say what is missing",
    answer: () => new HttpResponse(null, { status: 404 }),
    message: FAILED_MESSAGE,
  },
  {
    failure: 'no answer',
    answer: () => HttpResponse.error(),
    message: "Couldn't update the note. Check your connection.",
  },
])(
  'changes the flag back, with a message, when saving it gets $failure',
  async ({ answer, message }) => {
    const { handler, allowAnswer } = holdsFlagAnswer(answer);
    const screen = await renderAcmeNotes({ handlers: [handler] });
    const note = getRecruiterNote(screen);
    await getFlagButton(note).click();
    await expectImportant(note);

    allowAnswer();

    await expect.element(getToasts(screen)).toMatchTextContent(message);
    await expectNotImportant(note);
  },
);

it('changes back only the flag that failed, keeping what changed meanwhile', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderAcmeNotes({
    handlers: [
      http.put(NOTE_PATH, async ({ params, response }) => {
        if (params.noteId === INTERVIEW_NOTE.id) {
          return response(200).json(UNFLAGGED_NOTE);
        }
        await answerAllowed;
        return response.untyped(answerProblem(SERVER_ERROR));
      }),
    ],
  });
  const recruiterNote = getRecruiterNote(screen);
  const interviewNote = getNote({ screen, content: INTERVIEW_NOTE.content });
  await getFlagButton(recruiterNote).click();
  await getUnflagButton(interviewNote).click();
  await expectNotImportant(interviewNote);

  allowAnswer();

  await expect.element(getToasts(screen)).toMatchTextContent(FAILED_MESSAGE);
  await expectNotImportant(recruiterNote);
  await expectNotImportant(interviewNote);
});

it('says the Note no longer exists, and refreshes the list, when it was deleted elsewhere', async () => {
  let isDeletedElsewhere = false;
  const screen = await renderAcmeNotes({
    handlers: [
      http.get(NOTES_PATH, ({ response }) =>
        response(200).json(
          isDeletedElsewhere
            ? [{ ...INTERVIEW_NOTE, content: 'Changed elsewhere too' }]
            : [RECRUITER_NOTE, INTERVIEW_NOTE],
        ),
      ),
      http.put(NOTE_PATH, ({ response }) =>
        response.untyped(answerProblem(NOTE_NOT_FOUND)),
      ),
    ],
  });
  isDeletedElsewhere = true;

  await getFlagButton(getRecruiterNote(screen)).click();

  await expect
    .element(getToasts(screen))
    .toMatchTextContent('That note no longer exists.');
  await expect
    .element(getNoteItems(screen))
    .toMatchTextContent('Changed elsewhere too');
});

it('sends the User to the list with a message when the Job Application is gone', async () => {
  const { handlers, answerGone } = fakesAcmeGone();
  const screen = await renderAcmeNotes({ handlers });
  await getFlagButton(getRecruiterNote(screen)).click();

  answerGone();

  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  await expect
    .element(getToasts(screen))
    .toMatchTextContent(
      "Couldn't find that job application. It may have been deleted.",
    );
  expect(getToasts(screen).all()).toHaveLength(1);
  expect(screen.router.state.location.href).toBe('/');
});

it('leaves the User on another Job Application, with no message, when the flag finds the first one gone after they moved there', async () => {
  const { handlers, answerGone } = fakesAcmeGone();
  const screen = await renderAcmeNotes({ handlers });
  await getFlagButton(getRecruiterNote(screen)).click();
  await screen.router.navigate({ href: GLOBEX_PATH });
  const heading = screen.getByRole('heading', {
    level: 1,
    name: GLOBEX.company,
  });
  await expect.element(heading).toBeVisible();

  answerGone();

  await expectNoToast(screen);
  await expect.element(heading).toBeVisible();
  expect(screen.router.state.location.href).toBe(GLOBEX_PATH);
});

it('says so on the list when saving the flag fails after the User left the page', async () => {
  const { handler, allowAnswer } = holdsFlagAnswer(() =>
    answerProblem(SERVER_ERROR),
  );
  const screen = await renderAcmeNotes({ handlers: [handler] });
  await getFlagButton(getRecruiterNote(screen)).click();
  await goBackToList(screen);
  await expectNoToast(screen);

  allowAnswer();

  await expect.element(getToasts(screen)).toMatchTextContent(FAILED_MESSAGE);
  expect(screen.router.state.location.href).toBe('/');
});

it.for([
  { failure: 'a server error', problem: SERVER_ERROR },
  { failure: '"Note not found"', problem: NOTE_NOT_FOUND },
])(
  'says only "Note deleted" when the flag of a Note deleted meanwhile gets $failure',
  async ({ problem }) => {
    const { handler, allowAnswer } = holdsFlagAnswer(() =>
      answerProblem(problem),
    );
    const screen = await renderAcmeNotes({
      handlers: [
        handler,
        http.delete(NOTE_PATH, ({ response }) => response(204).empty()),
      ],
    });
    await getFlagButton(getRecruiterNote(screen)).click();
    await deleteRecruiterNote(screen);
    await expect.element(getToasts(screen)).toMatchTextContent('Note deleted');

    allowAnswer();

    await new Promise((resolve) => setTimeout(resolve, ANSWER_SETTLE_MS));
    expect(getToasts(screen).all()).toHaveLength(1);
    await expect.element(getToasts(screen)).toMatchTextContent('Note deleted');
  },
);

it('shows the saved flag, and only the delete message, when both the flag and a delete made meanwhile fail', async () => {
  const flag = holdsFlagAnswer(() => answerProblem(SERVER_ERROR));
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderAcmeNotes({
    handlers: [
      flag.handler,
      http.delete(NOTE_PATH, async ({ response }) => {
        await answerAllowed;
        return response.untyped(answerProblem(SERVER_ERROR));
      }),
    ],
  });
  await getFlagButton(getRecruiterNote(screen)).click();
  await deleteRecruiterNote(screen);
  flag.allowAnswer();
  await expectNoToast(screen);

  allowAnswer();

  await expect
    .element(getToasts(screen))
    .toMatchTextContent("Couldn't delete the note. Try again.");
  expect(getToasts(screen).all()).toHaveLength(1);
  await expectNotImportant(getRecruiterNote(screen));
});

it('shows the Note with its saved flag when a delete made meanwhile fails after the flag is saved', async () => {
  const flag = holdsFlagAnswer(() => HttpResponse.json(FLAGGED_NOTE));
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderAcmeNotes({
    handlers: [
      flag.handler,
      http.delete(NOTE_PATH, async ({ response }) => {
        await answerAllowed;
        return response.untyped(answerProblem(SERVER_ERROR));
      }),
    ],
  });
  await getFlagButton(getRecruiterNote(screen)).click();
  await deleteRecruiterNote(screen);
  flag.allowAnswer();
  await expectNoToast(screen);

  allowAnswer();

  await expect
    .element(getToasts(screen))
    .toMatchTextContent("Couldn't delete the note. Try again.");
  await expectImportant(getRecruiterNote(screen));
});

it('says the flag failed too when that happens after the delete has failed and the Note shows again', async () => {
  const { handler, allowAnswer } = holdsFlagAnswer(() =>
    answerProblem(SERVER_ERROR),
  );
  const screen = await renderAcmeNotes({
    handlers: [
      handler,
      http.delete(NOTE_PATH, ({ response }) =>
        response.untyped(answerProblem(SERVER_ERROR)),
      ),
    ],
  });
  await getFlagButton(getRecruiterNote(screen)).click();
  await deleteRecruiterNote(screen);
  await expect
    .element(getToasts(screen))
    .toMatchTextContent("Couldn't delete the note. Try again.");

  allowAnswer();

  await expect
    .element(screen.getByText(FAILED_MESSAGE, { exact: true }))
    .toBeVisible();
  await expectNotImportant(getRecruiterNote(screen));
});

it('fades and scales the badge out, and each new icon in, when the flag changes', async () => {
  const { handler, allowAnswer } = holdsFlagAnswer(() =>
    HttpResponse.json(UNFLAGGED_NOTE),
  );
  const screen = await renderAcmeNotes({ handlers: [handler] });
  const note = getNote({ screen, content: INTERVIEW_NOTE.content });
  const animations = recordAnimations(note);
  const badge = { text: 'Important', motions: ['fade', 'scale'] };
  const icon = { text: '', motions: ['fade', 'scale'] };

  await getUnflagButton(note).click();

  await expectNotImportant(note);
  expect(animations).toHaveLength(2);
  expect(animations).toEqual(expect.arrayContaining([badge, icon]));

  allowAnswer();

  await expect.element(getFlagButton(note)).toBeEnabled();
  await expect.poll(() => animations.slice(2)).toEqual([icon]);
});

it('brings the badge back from as far as it had faded when the change fails', async () => {
  const { handler, allowAnswer } = holdsFlagAnswer(
    () => new Response(null, { status: 500 }),
  );
  const screen = await renderAcmeNotes({ handlers: [handler] });
  const note = getNote({ screen, content: INTERVIEW_NOTE.content });
  const badge = note.getByText('Important', { exact: true }).element();
  const getOpacity = () => {
    let opacity = 1;
    for (
      let element: Element | null = badge;
      element !== null;
      element = element.parentElement
    ) {
      opacity *= Number(getComputedStyle(element).opacity);
    }
    return opacity;
  };
  const stopHolding = holdAnimationsAt({ container: note, ms: 50 });
  await getUnflagButton(note).click();
  await expect.poll(getOpacity).toBeLessThan(0.99);
  const fadedOpacity = getOpacity();
  expect(fadedOpacity).toBeGreaterThan(0.01);
  stopHolding();
  const animations = recordAnimations(note);
  holdAnimationsAt({ container: note, ms: 0 });

  allowAnswer();

  await expect
    .poll(() => animations.map(({ text }) => text))
    .toContain('Important');
  expect(getOpacity()).toBeCloseTo(fadedOpacity, 1);
});

it('shows the Notes and their badges with no animation when the page loads', async () => {
  const animations = recordAnimations(page.elementLocator(document.body));

  const screen = await renderAcmeNotes();

  await expectImportant(getNote({ screen, content: INTERVIEW_NOTE.content }));
  // An animation reports its start in the frame after it was added.
  await waitTwoFrames();
  expect(animations).toEqual([]);
});

it('only fades the badge and the icons with reduced motion', async () => {
  await commands.emulateReducedMotion('reduce');
  onTestFinished(() => commands.emulateReducedMotion(null));
  const screen = await renderAcmeNotes({
    handlers: [
      http.put(NOTE_PATH, ({ response }) => response(200).json(FLAGGED_NOTE)),
    ],
  });
  const note = getRecruiterNote(screen);
  const animations = recordAnimations(note);

  await getFlagButton(note).click();

  await expect
    .poll(() => animations)
    .toContainEqual({ text: 'Important', motions: ['fade'] });
  await expect.element(getUnflagButton(note)).toBeEnabled();
  await expect
    .poll(() => animations)
    .toContainEqual({ text: '', motions: ['fade'] });
  expect(animations.flatMap(({ motions }) => motions)).not.toContain('scale');
});
