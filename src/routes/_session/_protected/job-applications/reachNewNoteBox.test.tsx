import { expect, it, onTestFinished } from 'vitest';
import { commands, userEvent, type Locator } from 'vitest/browser';

import {
  finishHeldAnimations,
  getHeldAnimations,
  holdAnimationsAt,
} from '@/test/animations.ts';
import { clickAtOnce } from '@/test/clickAtOnce.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import { deleteRecruiterNote } from '@/test/noteChanges.ts';
import {
  getNoteItems,
  INTERVIEW_NOTE,
  NOTE_PATH,
  NOTES_PATH,
  RECRUITER_NOTE,
} from '@/test/notes.ts';
import { renderAcmeNotes } from '@/test/renderAcmeNotes.ts';
import type { renderRoute } from '@/test/renderRoute.tsx';
import { setViewport } from '@/test/viewport.ts';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

const WINDOWS = [
  { width: 1280, height: 800 },
  { width: 350, height: 740 },
];
const NINE_NOTES = Array.from({ length: 9 }, (_, index) => ({
  ...RECRUITER_NOTE,
  id: `0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f2c0${index}`,
}));
const LONG_TEXT = 'A line of the note\n'.repeat(40);
// The box's padding and border, above and below what is in it.
const BOX_EDGES_PX = 42;
// Twice as long as a new card takes to unfold.
const MOTION_SETTLE_MS = 600;

function getNewNoteButton(screen: Screen) {
  return screen.getByRole('button', { name: 'New note' });
}

function getNotesSection(screen: Screen) {
  return screen.getByRole('region', { name: /^Notes \(/ });
}

function getBox(screen: Screen) {
  return screen.getByRole('textbox', { name: 'New note' });
}

function getAddButton(screen: Screen) {
  return screen.getByRole('button', { name: 'Add note' });
}

function acceptsNotes({
  answerAllowed = Promise.resolve(),
}: { answerAllowed?: Promise<void> } = {}) {
  let addedCount = 0;
  return http.post(NOTES_PATH, async ({ request, response }) => {
    const { content } = await request.clone().json();
    await answerAllowed;
    addedCount += 1;
    return response(201).json({
      ...INTERVIEW_NOTE,
      id: `0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f2d0${addedCount}`,
      content,
    });
  });
}

function getHeaderBottom(screen: Screen) {
  return getRect(screen.getByRole('banner')).bottom;
}

function getRect(locator: Locator) {
  return locator.element().getBoundingClientRect();
}

function isTextFieldInView(screen: Screen) {
  const { top, bottom } = getRect(getBox(screen));
  return top >= getHeaderBottom(screen) && bottom <= window.innerHeight;
}

function isWholeBoxInView(screen: Screen) {
  return (
    getRect(getBox(screen)).top >= getHeaderBottom(screen) &&
    getRect(getAddButton(screen)).bottom <= window.innerHeight
  );
}

async function scrollAway(screen: Screen) {
  await userEvent.wheel(getBox(screen), { delta: { y: -1500 } });
  // Until the text field has left the screen and the scroll has ended.
  await expect
    .poll(() => getRect(getBox(screen)).top)
    .toBeGreaterThan(window.innerHeight);
  await waitForMotion();
}

async function waitForMotion() {
  await new Promise((resolve) => setTimeout(resolve, MOTION_SETTLE_MS));
}

async function expectBoxInViewOnceSettled(screen: Screen) {
  await waitForMotion();
  expect(isWholeBoxInView(screen)).toBe(true);
}

async function addNote({
  screen,
  content,
  save,
}: {
  screen: Screen;
  content: string;
  save: () => Promise<void>;
}) {
  const count = getNoteItems(screen).all().length;
  await getBox(screen).fill(content);
  await save();
  await expect.poll(() => getNoteItems(screen).all().length).toBe(count + 1);
}

// At the end of a page whose window is as tall as the header and the box, plus
// the spare height: the space under the box pushes its top under the header.
async function renderBoxUnderHeader({ spareHeight }: { spareHeight: number }) {
  const screen = await renderAcmeNotes({
    notes: NINE_NOTES,
    handlers: [acceptsNotes()],
  });
  await getBox(screen).fill('Call back');
  // The "New note" button's own text comes first.
  const texts = screen.getByText('New note', { exact: true });
  expect(texts.all()).toHaveLength(2);
  const label = texts.nth(1);
  const contentHeight =
    getRect(getAddButton(screen)).bottom - getRect(label).top;
  await setViewport({
    height: Math.ceil(
      getHeaderBottom(screen) + contentHeight + BOX_EDGES_PX + spareHeight,
    ),
  });
  window.scrollTo({ top: document.documentElement.scrollHeight });
  expect(getRect(label).top).toBeLessThan(getHeaderBottom(screen));
  return { screen, label };
}

async function saveSlowly(save: (screen: Screen) => Promise<void>) {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderAcmeNotes({
    notes: NINE_NOTES,
    handlers: [acceptsNotes({ answerAllowed })],
  });
  await getBox(screen).fill('Call back');
  window.scrollTo({ top: document.documentElement.scrollHeight });
  await save(screen);
  await expect.element(getAddButton(screen)).toBeDisabled();
  return { screen, allowAnswer };
}

// Adds a long Note and stops its card partway through unfolding.
async function holdUnfoldingCard() {
  const screen = await renderAcmeNotes({
    notes: NINE_NOTES,
    handlers: [acceptsNotes()],
  });
  const stopHolding = holdAnimationsAt({
    container: getNotesSection(screen),
    ms: 100,
  });
  await addNote({
    screen,
    content: LONG_TEXT,
    save: () => getAddButton(screen).click(),
  });
  const newCard = getNoteItems(screen).last().element();
  await expect.poll(() => getHeldAnimations(newCard).length).toBeGreaterThan(0);
  await expect.poll(() => isWholeBoxInView(screen)).toBe(true);
  function finishUnfolding() {
    stopHolding();
    finishHeldAnimations(getNotesSection(screen).element());
  }
  return { screen, finishUnfolding };
}

const waysToSave = [
  {
    way: 'the button',
    save: (screen: Screen) => getAddButton(screen).click(),
  },
  {
    way: 'Ctrl+Enter',
    save: () => userEvent.keyboard('{Control>}{Enter}{/Control}'),
  },
];

it.for(WINDOWS)(
  'leads from "New note" to the box, keeping what is in it, at $width×$height',
  async (size) => {
    await setViewport(size);
    const screen = await renderAcmeNotes({ notes: NINE_NOTES });
    await getBox(screen).fill('Half a thou');
    window.scrollTo({ top: 0 });
    expect(isWholeBoxInView(screen)).toBe(false);

    await getNewNoteButton(screen).click();

    await expect.element(getBox(screen)).toHaveFocus();
    await expect.poll(() => isWholeBoxInView(screen)).toBe(true);
    await expect.element(getBox(screen)).toHaveValue('Half a thou');
  },
);

it('scrolls to the box smoothly, or at once with reduced motion', async () => {
  const screen = await renderAcmeNotes({ notes: NINE_NOTES });

  clickAtOnce(getNewNoteButton(screen));

  expect(isWholeBoxInView(screen)).toBe(false);
  await expect.poll(() => isWholeBoxInView(screen)).toBe(true);

  await commands.emulateReducedMotion('reduce');
  onTestFinished(() => commands.emulateReducedMotion(null));
  window.scrollTo({ top: 0 });
  clickAtOnce(getNewNoteButton(screen));

  expect(isWholeBoxInView(screen)).toBe(true);
});

it('has no "New note" button without any Note, and moves nothing when it comes', async () => {
  const screen = await renderAcmeNotes({
    notes: [RECRUITER_NOTE],
    handlers: [
      acceptsNotes(),
      http.delete(NOTE_PATH, ({ response }) => response(204).empty()),
    ],
  });
  // The title is centred on its line, so it moves when the line's height does.
  const section = getNotesSection(screen);
  const getSpaceAboveTitle = () =>
    getRect(section.getByRole('heading', { name: /^Notes \(/ })).top -
    getRect(section).top;
  const spaceWithButton = getSpaceAboveTitle();

  await deleteRecruiterNote(screen);

  await expect.element(getNewNoteButton(screen)).not.toBeInTheDocument();
  expect(getSpaceAboveTitle()).toBe(spaceWithButton);

  await getBox(screen).fill('Call back');
  await getAddButton(screen).click();

  await expect.element(getNewNoteButton(screen)).toBeVisible();
  expect(getSpaceAboveTitle()).toBe(spaceWithButton);
});

it.for(
  WINDOWS.flatMap((size) => waysToSave.map((way) => ({ ...size, ...way }))),
)(
  'keeps the box in view after two Notes, a long one too, saved with $way at $width×$height',
  async ({ width, height, save }) => {
    await setViewport({ width, height });
    const screen = await renderAcmeNotes({
      notes: NINE_NOTES,
      handlers: [acceptsNotes()],
    });

    await addNote({ screen, content: 'Call back', save: () => save(screen) });
    await expectBoxInViewOnceSettled(screen);

    await addNote({ screen, content: LONG_TEXT, save: () => save(screen) });
    await expectBoxInViewOnceSettled(screen);
    await expect.element(getBox(screen)).toHaveFocus();
  },
);

it('keeps the box in view after a long Note with reduced motion', async () => {
  await commands.emulateReducedMotion('reduce');
  onTestFinished(() => commands.emulateReducedMotion(null));
  const screen = await renderAcmeNotes({
    notes: NINE_NOTES,
    handlers: [acceptsNotes()],
  });

  await addNote({
    screen,
    content: LONG_TEXT,
    save: () => getAddButton(screen).click(),
  });

  await expectBoxInViewOnceSettled(screen);
});

it('keeps the box in view while the new card unfolds', async () => {
  const { screen, finishUnfolding } = await holdUnfoldingCard();

  finishUnfolding();

  await expectBoxInViewOnceSettled(screen);
});

it('brings the whole box into view when its button was out of view at the save', async () => {
  const screen = await renderAcmeNotes({
    notes: NINE_NOTES,
    handlers: [acceptsNotes()],
  });
  await getBox(screen).fill('Call back');
  window.scrollBy({
    top: getRect(getBox(screen)).bottom - window.innerHeight,
  });
  expect(isWholeBoxInView(screen)).toBe(false);

  await userEvent.keyboard('{Control>}{Enter}{/Control}');

  await expect.element(getBox(screen)).toHaveValue('');
  await expectBoxInViewOnceSettled(screen);
});

it('leaves a User who scrolls away while the Note saves where they are', async () => {
  const { screen, allowAnswer } = await saveSlowly((rendered) =>
    getAddButton(rendered).click(),
  );
  await scrollAway(screen);
  const { scrollY } = window;

  allowAnswer();

  await expect.element(getBox(screen)).toHaveValue('');
  await waitForMotion();
  expect(window.scrollY).toBe(scrollY);
});

it('leaves a User who scrolls away while a failed Note is saved again where they are', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderAcmeNotes({
    notes: NINE_NOTES,
    handlers: [
      http.post(
        NOTES_PATH,
        ({ response }) => response.untyped(new Response(null, { status: 500 })),
        { once: true },
      ),
      acceptsNotes({ answerAllowed }),
    ],
  });
  await getBox(screen).fill('Call back');
  await getAddButton(screen).click();
  await expect
    .element(getNotesSection(screen).getByRole('alert'))
    .toBeVisible();
  await getAddButton(screen).click();
  await expect.element(getAddButton(screen)).toBeDisabled();
  await scrollAway(screen);
  const { scrollY } = window;

  allowAnswer();

  await expect.element(getBox(screen)).toHaveValue('');
  await waitForMotion();
  expect(window.scrollY).toBe(scrollY);
});

it('leaves a User who scrolls away again after "New note" where they are', async () => {
  const { screen, allowAnswer } = await saveSlowly((rendered) =>
    getAddButton(rendered).click(),
  );
  await scrollAway(screen);
  await getNewNoteButton(screen).click();
  await expectBoxInViewOnceSettled(screen);
  await userEvent.wheel(getBox(screen), { delta: { y: -300 } });
  await waitForMotion();
  expect(isWholeBoxInView(screen)).toBe(false);
  const { scrollY } = window;

  allowAnswer();

  await expect.element(getBox(screen)).toHaveValue('');
  await waitForMotion();
  expect(window.scrollY).toBe(scrollY);
});

it('keeps following after a small scroll that leaves the box in view', async () => {
  const { screen, allowAnswer } = await saveSlowly(() =>
    userEvent.keyboard('{Control>}{Enter}{/Control}'),
  );
  // Less than the space under the box, so all of it stays in view.
  const { scrollY } = window;
  await userEvent.wheel(getBox(screen), { delta: { y: -20 } });
  await waitForMotion();
  expect(window.scrollY).toBeLessThan(scrollY);
  expect(isWholeBoxInView(screen)).toBe(true);

  allowAnswer();

  await expect.element(getBox(screen)).toHaveValue('');
  await expectBoxInViewOnceSettled(screen);
  await expect.element(getBox(screen)).toHaveFocus();
});

it('brings the box back for a User who scrolls towards it while the Note saves', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderAcmeNotes({
    notes: NINE_NOTES,
    handlers: [acceptsNotes({ answerAllowed })],
  });
  await getBox(screen).fill('Call back');
  window.scrollBy({
    top: getRect(getBox(screen)).top + 60 - window.innerHeight,
  });
  await userEvent.keyboard('{Control>}{Enter}{/Control}');
  await expect.element(getAddButton(screen)).toBeDisabled();
  const { scrollY } = window;
  await userEvent.wheel(getNoteItems(screen).last(), { delta: { y: 20 } });
  await waitForMotion();
  expect(window.scrollY).toBeGreaterThan(scrollY);
  expect(isWholeBoxInView(screen)).toBe(false);

  allowAnswer();

  await expect.element(getBox(screen)).toHaveValue('');
  await expectBoxInViewOnceSettled(screen);
});

it('goes on following when the User scrolls down while the new card unfolds', async () => {
  const { screen, finishUnfolding } = await holdUnfoldingCard();
  const { scrollY } = window;

  await userEvent.wheel(getBox(screen), { delta: { y: 20 } });
  await waitForMotion();
  expect(window.scrollY).toBeGreaterThan(scrollY);
  finishUnfolding();

  await expectBoxInViewOnceSettled(screen);
});

it('leaves a User who scrolls away while the new card unfolds where they are', async () => {
  const { screen, finishUnfolding } = await holdUnfoldingCard();

  await scrollAway(screen);
  const { scrollY } = window;
  finishUnfolding();

  await waitForMotion();
  expect(window.scrollY).toBe(scrollY);
});

it('leaves the focus with a User who presses the page outside the box while the Note saves', async () => {
  const { screen, allowAnswer } = await saveSlowly(() =>
    userEvent.keyboard('{Control>}{Enter}{/Control}'),
  );
  await getNoteItems(screen).last().getByText(RECRUITER_NOTE.content).click();

  allowAnswer();

  await expect.element(getBox(screen)).toHaveValue('');
  await waitForMotion();
  await expect.element(getBox(screen)).not.toHaveFocus();
});

it('follows again once "New note" has led back to the box while the Note saves', async () => {
  const { screen, allowAnswer } = await saveSlowly((rendered) =>
    getAddButton(rendered).click(),
  );
  await scrollAway(screen);

  await getNewNoteButton(screen).click();
  allowAnswer();

  await expect.element(getBox(screen)).toHaveValue('');
  await expectBoxInViewOnceSettled(screen);
});

it('leaves the focus and the page where they are for a User who has left the box', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderAcmeNotes({
    notes: NINE_NOTES,
    handlers: [acceptsNotes({ answerAllowed })],
  });
  await getBox(screen).fill('Call back');
  await userEvent.keyboard('{Control>}{Enter}{/Control}');
  await expect.element(getAddButton(screen)).toBeDisabled();
  await userEvent.tab({ shift: true });
  const deleteButton = getNoteItems(screen)
    .last()
    .getByRole('button', { name: 'Delete note' });
  await expect.element(deleteButton).toHaveFocus();
  // Kept, as the new Note's button is the last one later.
  const focusedButton = deleteButton.element();
  const { scrollY } = window;

  allowAnswer();

  await expect.element(getBox(screen)).toHaveValue('');
  await waitForMotion();
  expect(document.activeElement).toBe(focusedButton);
  expect(window.scrollY).toBe(scrollY);
});

it('shows the box clear of the header after a save, in a window just tall enough for both', async () => {
  const { screen, label } = await renderBoxUnderHeader({ spareHeight: 4 });

  await userEvent.keyboard('{Control>}{Enter}{/Control}');

  await expect.element(getBox(screen)).toHaveValue('');
  await expectBoxInViewOnceSettled(screen);
  expect(getRect(label).top).toBeGreaterThanOrEqual(getHeaderBottom(screen));
});

it('shows the text field when the window is too short for the whole box', async () => {
  const { screen } = await renderBoxUnderHeader({ spareHeight: -60 });

  await userEvent.keyboard('{Control>}{Enter}{/Control}');

  await expect.element(getBox(screen)).toHaveValue('');
  await waitForMotion();
  expect(isTextFieldInView(screen)).toBe(true);

  window.scrollTo({ top: 0 });
  await getNewNoteButton(screen).click();

  await expect.poll(() => isTextFieldInView(screen)).toBe(true);
});
