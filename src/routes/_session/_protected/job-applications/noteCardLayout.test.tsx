import { HttpResponse } from 'msw';
import { beforeEach, expect, it, onTestFinished } from 'vitest';
import { commands, type Locator } from 'vitest/browser';

import type { components } from '@/shared/api/schema.d.ts';
import {
  finishHeldAnimations,
  getHeldAnimations,
  holdAnimationsAt,
} from '@/test/animations.ts';
import { holdsFlagAnswer } from '@/test/noteChanges.ts';
import {
  getNote,
  getNoteItems,
  INTERVIEW_NOTE,
  RECRUITER_NOTE,
} from '@/test/notes.ts';
import { renderAcmeNotes } from '@/test/renderAcmeNotes.ts';
import { emulateTouchScreen } from '@/test/touchScreen.ts';
import { setViewport } from '@/test/viewport.ts';

type Note = components['schemas']['NoteResponse'];

const PHONE_WIDTH = 350;
const UPDATED_AT = '2026-12-10T08:05:00.654321Z';

const EVERY_KIND_OF_NOTE = [
  RECRUITER_NOTE,
  INTERVIEW_NOTE,
  { ...RECRUITER_NOTE, id: 'updated', updatedAt: UPDATED_AT },
  { ...INTERVIEW_NOTE, id: 'important-updated', updatedAt: UPDATED_AT },
] satisfies Note[];

const FLAG_CHANGES = [
  { change: 'marked important', startNote: RECRUITER_NOTE },
  { change: 'unmarked', startNote: INTERVIEW_NOTE },
];

beforeEach(async () => {
  await emulateTouchScreen();
  await setViewport({ width: PHONE_WIDTH });
});

async function renderNoteToToggle(startNote: Note) {
  const { handler, allowAnswer } = holdsFlagAnswer(() =>
    HttpResponse.json({
      ...startNote,
      important: !startNote.important,
      updatedAt: UPDATED_AT,
    } satisfies Note),
  );
  const screen = await renderAcmeNotes({ handlers: [handler] });
  const note = getNote({ screen, content: startNote.content });
  const toggle = note.getByRole('button', { name: /as important$/ });
  // Scrolls the toggle into view now, so the press doesn't move the page.
  await toggle.hover();
  return {
    note,
    toggle,
    text: note.getByText(startNote.content),
    allowAnswer,
  };
}

function getPlace(locator: Locator) {
  const { left, top } = locator.element().getBoundingClientRect();
  return { left, top };
}

function getButtonPlacesInCard(card: Locator) {
  const { right, top } = card.element().getBoundingClientRect();
  return card
    .getByRole('button')
    .all()
    .map(getPlace)
    .map((place) => ({
      fromRight: right - place.left,
      fromTop: place.top - top,
    }));
}

function expectBadge(note: Locator) {
  return expect.element(note.getByText('Important', { exact: true }));
}

it.for([350, 320])(
  "keeps the buttons in the same corner of every Note's card at %ipx",
  async (width) => {
    await setViewport({ width });

    const screen = await renderAcmeNotes({ notes: EVERY_KIND_OF_NOTE });

    const [first, ...others] = getNoteItems(screen)
      .all()
      .map(getButtonPlacesInCard);
    expect(first).toHaveLength(3);
    expect(others).toEqual([first, first, first]);
  },
);

it.for(FLAG_CHANGES)(
  'keeps the toggle where it is when a Note is $change, and after the answer',
  async ({ startNote }) => {
    const { note, toggle, allowAnswer } = await renderNoteToToggle(startNote);
    const place = getPlace(toggle);

    await toggle.click();

    await (startNote.important
      ? expectBadge(note).not.toBeInTheDocument()
      : expectBadge(note).toBeVisible());
    expect(getPlace(toggle)).toEqual(place);

    allowAnswer();

    await expect.element(note.getByText(/updated/)).toBeVisible();
    expect(getPlace(toggle)).toEqual(place);
  },
);

it.for(FLAG_CHANGES)(
  "slides the text below the badge's line when a Note is $change",
  async ({ startNote }) => {
    const { note, toggle, text } = await renderNoteToToggle(startNote);
    const startTop = getPlace(text).top;
    holdAnimationsAt({ container: note, ms: 50 });

    await toggle.click();

    await expect.poll(() => getPlace(text).top).not.toBe(startTop);
    await expect
      .poll(() => getHeldAnimations(note.element()).length)
      .toBeGreaterThan(0);
    const heldTop = getPlace(text).top;
    finishHeldAnimations(note.element());
    await expect.poll(() => getPlace(text).top).not.toBe(heldTop);
    const endTop = getPlace(text).top;
    expect(Math.sign(heldTop - startTop)).toBe(Math.sign(endTop - heldTop));
  },
);

it.for(FLAG_CHANGES)(
  'moves the text in one step with reduced motion when a Note is $change',
  async ({ startNote }) => {
    await commands.emulateReducedMotion('reduce');
    onTestFinished(() => commands.emulateReducedMotion(null));
    const { note, toggle, text } = await renderNoteToToggle(startNote);
    const startTop = getPlace(text).top;
    holdAnimationsAt({ container: note, ms: 50 });

    await toggle.click();

    await expect.element(toggle).toBeDisabled();
    await expect
      .poll(() => getHeldAnimations(note.element()).length)
      .toBeGreaterThan(0);
    const heldTop = getPlace(text).top;
    finishHeldAnimations(note.element());
    await expect.poll(() => getPlace(text).top).not.toBe(startTop);
    // Marking moves the text at once; unmarking, once the badge has faded out.
    expect(heldTop).toBe(startNote.important ? startTop : getPlace(text).top);
  },
);
