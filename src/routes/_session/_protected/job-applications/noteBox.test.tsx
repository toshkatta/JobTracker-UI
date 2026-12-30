import { beforeEach, expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent, type Locator } from 'vitest/browser';

import { http } from '@/test/http.ts';
import {
  getNoteItems,
  INTERVIEW_NOTE,
  NOTES_PATH,
  RECRUITER_NOTE,
} from '@/test/notes.ts';
import { renderAcmeNotes } from '@/test/renderAcmeNotes.ts';
import type { renderRoute } from '@/test/renderRoute.tsx';
import { emulateTouchScreen } from '@/test/touchScreen.ts';
import { setViewport, showHeaderControls } from '@/test/viewport.ts';

beforeEach(showHeaderControls);
beforeEach(() => emulateUserAgent(WINDOWS_USER_AGENT));

type Screen = Awaited<ReturnType<typeof renderRoute>>;

const FOUR_LINES = 'One\nTwo\nThree\nFour';
const TEN_LINES = 'A line of the note\n'.repeat(10);
const LONG_TEXT = 'A line of the note\n'.repeat(80);
const WINDOWS_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
const MAC_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';

function getNewNoteBox(screen: Screen) {
  return screen.getByRole('textbox', { name: 'New note' });
}

// Lasts until the test ends.
function emulateUserAgent(userAgent: string) {
  const getter = vi.spyOn(navigator, 'userAgent', 'get');
  getter.mockReturnValue(userAgent);
  onTestFinished(() => getter.mockRestore());
}

function getHeight(locator: Locator) {
  return locator.element().getBoundingClientRect().height;
}

function getGapAboveAddButton(screen: Screen) {
  const addButton = screen.getByRole('button', { name: 'Add note' });
  return (
    addButton.element().getBoundingClientRect().top -
    getNewNoteBox(screen).element().getBoundingClientRect().bottom
  );
}

function getHeightLimit() {
  return window.innerHeight * 0.4;
}

async function openEditModal(screen: Screen) {
  await getNoteItems(screen)
    .first()
    .getByRole('button', { name: 'Edit note', exact: true })
    .click();
  const modal = screen.getByRole('dialog', { name: 'Edit note' });
  await expect.element(modal).toBeVisible();
  return modal;
}

it('grows the box past four lines of text up to 40% of the window, and shrinks it back', async () => {
  const screen = await renderAcmeNotes();
  const box = getNewNoteBox(screen);
  const startingHeight = getHeight(box);

  await box.fill(FOUR_LINES);
  expect(getHeight(box)).toBe(startingHeight);

  await box.fill(TEN_LINES);
  expect(getHeight(box)).toBeGreaterThan(startingHeight);
  expect(getHeight(box)).toBeLessThan(getHeightLimit());

  await box.fill(LONG_TEXT);
  expect(getHeight(box)).toBeCloseTo(getHeightLimit(), 0);

  await box.fill('');
  expect(getHeight(box)).toBe(startingHeight);
});

it('brings the box back to its first height once a long Note is added', async () => {
  const screen = await renderAcmeNotes({
    handlers: [
      http.post(NOTES_PATH, ({ response }) =>
        response(201).json({ ...INTERVIEW_NOTE, content: TEN_LINES }),
      ),
    ],
    notes: [RECRUITER_NOTE],
  });
  const box = getNewNoteBox(screen);
  const startingHeight = getHeight(box);
  await box.fill(TEN_LINES);
  expect(getHeight(box)).toBeGreaterThan(startingHeight);

  await screen.getByRole('button', { name: 'Add note' }).click();

  await expect.element(box).toHaveValue('');
  expect(getHeight(box)).toBe(startingHeight);
});

it('opens a long Note with the box at its limit and the buttons in view, in a small window', async () => {
  await setViewport({ width: 350, height: 450 });
  const screen = await renderAcmeNotes({
    notes: [{ ...RECRUITER_NOTE, content: LONG_TEXT }],
  });

  const modal = await openEditModal(screen);

  const box = modal.getByRole('textbox', { name: 'Note' });
  // Not getHeight, which the modal's opening zoom changes.
  expect(box.element().clientHeight).toBeCloseTo(getHeightLimit(), -1);
  await expect
    .element(modal.getByRole('button', { name: 'Save changes' }))
    .toBeInViewport({ ratio: 1 });
  await expect
    .element(modal.getByRole('button', { name: 'Cancel' }))
    .toBeInViewport({ ratio: 1 });
});

it('says that Ctrl+Enter saves while the box for a new Note has the focus, moving nothing', async () => {
  const screen = await renderAcmeNotes();
  const hint = screen.getByText('Ctrl+Enter to save', { exact: true });
  await expect.element(hint).not.toBeVisible();
  const gapWithoutHint = getGapAboveAddButton(screen);

  await getNewNoteBox(screen).click();

  await expect.element(hint).toBeVisible();
  expect(getGapAboveAddButton(screen)).toBe(gapWithoutHint);

  await userEvent.tab();

  await expect.element(hint).not.toBeVisible();
});

it('says that ⌘+Enter saves on a Mac, in the edit modal too', async () => {
  emulateUserAgent(MAC_USER_AGENT);
  const screen = await renderAcmeNotes();

  const modal = await openEditModal(screen);

  await expect
    .element(modal.getByText('⌘+Enter to save', { exact: true }))
    .toBeVisible();
});

it('shows no shortcut on a touch screen, and keeps no room for it', async () => {
  const screen = await renderAcmeNotes();
  const box = getNewNoteBox(screen);
  const gapWithMouse = getGapAboveAddButton(screen);

  await emulateTouchScreen();
  await box.click();

  await expect.element(box).toHaveFocus();
  await expect
    .element(page.getByText('Ctrl+Enter to save', { exact: true }))
    .not.toBeVisible();
  expect(getGapAboveAddButton(screen)).toBeLessThan(gapWithMouse);
});
