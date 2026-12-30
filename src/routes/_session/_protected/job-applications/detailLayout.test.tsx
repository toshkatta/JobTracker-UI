import { expect, it } from 'vitest';
import type { Locator } from 'vitest/browser';

import { renderAcmeNotes } from '@/test/renderAcmeNotes.ts';
import { setViewport } from '@/test/viewport.ts';

const WIDE_WIDTH = 1280;

function getStyle(locator: Locator) {
  return getComputedStyle(locator.element());
}

function countDetailLines(main: Locator) {
  const tops = main
    .getByRole('term')
    .elements()
    .map((label) => label.getBoundingClientRect().top);
  return new Set(tops).size;
}

it('shows the company larger than the "Notes" heading, and the position in the same colour as the company', async () => {
  await setViewport({ width: WIDE_WIDTH });
  const screen = await renderAcmeNotes();
  const company = screen.getByRole('heading', { level: 1, name: 'Acme' });
  const notes = screen.getByRole('heading', { name: /^Notes/ });
  const position = screen
    .getByRole('main')
    .getByText('Backend Developer', { exact: true });

  expect(parseFloat(getStyle(company).fontSize)).toBeGreaterThan(
    parseFloat(getStyle(notes).fontSize),
  );
  expect(getStyle(position).color).toBe(getStyle(company).color);
});

it.for([
  { width: 639, lines: 4 },
  { width: 640, lines: 2 },
  { width: 800, lines: 2 },
  { width: 1023, lines: 2 },
  { width: 1024, lines: 4 },
  { width: WIDE_WIDTH, lines: 4 },
])(
  'shows the four details on $lines lines in a window $width pixels wide',
  async ({ width, lines }) => {
    await setViewport({ width });
    const screen = await renderAcmeNotes();

    expect(countDetailLines(screen.getByRole('main'))).toBe(lines);
  },
);

it('takes a press on "Back to the list" only on its arrow and text, not on the space after them', async () => {
  const screen = await renderAcmeNotes();
  const link = screen.getByRole('link', { name: 'Back to the list' }).element();
  const text = document.createRange();
  text.selectNodeContents(link);
  const { left, right, top, height } = text.getBoundingClientRect();
  const getPressed = (x: number) =>
    document.elementFromPoint(x, top + height / 2);

  expect(link.contains(getPressed(left + 1))).toBe(true);
  expect(link.contains(getPressed(right - 1))).toBe(true);
  expect(link.contains(getPressed(right + 5))).toBe(false);
});
