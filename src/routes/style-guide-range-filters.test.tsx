import { expect, it } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';

import { waitTwoFrames } from '@/test/frames.ts';
import { expectStaysOpen, getDiscardConfirmation } from '@/test/modals.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { setViewport } from '@/test/viewport.ts';

async function renderRangeState(state: string) {
  const screen = await renderRoute({ url: '/style-guide' });
  const range = screen
    .getByRole('region', { name: 'Date-time range field' })
    .getByRole('group', { name: state })
    .getByRole('group', { name: 'Applied On' });
  return { range, ...getEnds(range) };
}

function getEnds(range: Locator) {
  return {
    from: range.getByRole('textbox', { name: 'From' }),
    to: range.getByRole('textbox', { name: 'To' }),
  };
}

async function openFilters() {
  const screen = await renderRoute({ url: '/style-guide' });
  const region = screen.getByRole('region', { name: 'Filters modal' });
  const opener = region.getByRole('button', { name: 'Open filters modal' });
  await opener.click();
  const modal = screen.getByRole('dialog', { name: 'Filters' });
  await expect.element(modal).toBeVisible();
  const appliedOn = modal.getByRole('group', { name: 'Applied On' });
  return {
    screen,
    opener,
    modal,
    applied: region.getByRole('status'),
    appliedOn,
    ...getEnds(appliedOn),
  };
}

function getPresets(range: Locator) {
  return ['Last 7 days', 'Last 30 days', 'Last 3 months'].map((name) =>
    range.getByRole('button', { name }),
  );
}

function getFooterButtons(modal: Locator) {
  return ['Clear', 'Cancel', 'Apply'].map((name) =>
    modal.getByRole('button', { name }),
  );
}

function getBoxes(buttons: Locator[]) {
  return buttons.map((button) => button.element().getBoundingClientRect());
}

function countRows(buttons: Locator[]) {
  return new Set(getBoxes(buttons).map(({ top }) => top)).size;
}

function countWidths(buttons: Locator[]) {
  return new Set(getBoxes(buttons).map(({ width }) => width)).size;
}

// The ways to close the modal without applying its draft.
const discards = {
  Cancel: async (modal: Locator) => {
    await modal.getByRole('button', { name: 'Cancel' }).click();
  },
  Escape: async () => {
    await userEvent.keyboard('{Escape}');
  },
  'the close button': async (modal: Locator) => {
    await modal.getByRole('button', { name: 'Close' }).click();
  },
};

it('names the ends of a range "From" and "To" in their group, in the fixed format', async () => {
  const { from, to } = await renderRangeState('Both ends');

  await expect.element(from).toHaveValue('2 Dec 2026, 09:30');
  await expect.element(to).toHaveValue('10 Dec 2026, 08:00');
});

it('offers whole hours in the time list', async () => {
  const { range, from } = await renderRangeState('Both ends');

  await from.click();

  const times = range.getByRole('listbox', { name: 'Time' });
  await expect.element(times).toBeVisible();
  expect(
    times
      .getByRole('option')
      .elements()
      .map((option) => option.textContent),
  ).toEqual(
    Array.from(
      { length: 24 },
      (_, hour) => `${String(hour).padStart(2, '0')}:00`,
    ),
  );
});

it('greys out the days before "From" in the "To" calendar, and earlier times on its day', async () => {
  const { range, to } = await renderRangeState('Both ends');
  await to.click();
  const getDay = (name: string) => range.getByRole('gridcell', { name });

  await expect
    .element(getDay('Not available Tuesday, December 1st, 2026'))
    .toHaveAttribute('aria-disabled', 'true');
  // The day itself can be picked, but no moment on it before "From".
  await getDay('Choose Wednesday, December 2nd, 2026').click();

  await expect.element(to).toHaveValue('2 Dec 2026, 09:30');
  await expect
    .element(range.getByRole('option', { name: '09:00' }))
    .toHaveAttribute('aria-disabled', 'true');
  await range.getByRole('option', { name: '10:00' }).click();
  await expect.element(to).toHaveValue('2 Dec 2026, 10:00');
});

it('offers the times of the day "From" is on while "To" is empty', async () => {
  const { range, to } = await renderRangeState('Only one end');
  await to.click();
  const getTime = (name: string) => range.getByRole('option', { name });

  await expect
    .element(getTime('09:00'))
    .toHaveAttribute('aria-disabled', 'true');
  await getTime('10:00').click();

  await expect.element(to).toHaveValue('2 Dec 2026, 10:00');
});

it('greys out the days after "To" in the "From" calendar, and later times on its day', async () => {
  const { range, from } = await renderRangeState('Both ends');
  await from.click();
  const getDay = (name: string) => range.getByRole('gridcell', { name });

  await expect
    .element(getDay('Not available Friday, December 11th, 2026'))
    .toHaveAttribute('aria-disabled', 'true');
  // The day itself can be picked, but no moment on it after "To".
  await getDay('Choose Thursday, December 10th, 2026').click();

  await expect.element(from).toHaveValue('10 Dec 2026, 08:00');
  await expect
    .element(range.getByRole('option', { name: '09:00' }))
    .toHaveAttribute('aria-disabled', 'true');
  await range.getByRole('option', { name: '07:00' }).click();
  await expect.element(from).toHaveValue('10 Dec 2026, 07:00');
});

it('offers the times of the day "To" is on while "From" is empty', async () => {
  const { range, from } = await renderRangeState('Both ends');
  await from.fill('');
  await from.click();
  const getTime = (name: string) => range.getByRole('option', { name });

  await expect
    .element(getTime('09:00'))
    .toHaveAttribute('aria-disabled', 'true');
  await getTime('07:00').click();

  await expect.element(from).toHaveValue('10 Dec 2026, 07:00');
});

it('keeps the calendar open when a day is picked with Enter, so a time can follow', async () => {
  const { range, from } = await renderRangeState('Both ends');
  const times = range.getByRole('listbox', { name: 'Time' });
  await from.click();
  await expect.element(times).toBeVisible();
  await userEvent.keyboard('{ArrowDown}');
  await expect
    .element(
      range.getByRole('gridcell', {
        name: 'Choose Wednesday, December 2nd, 2026',
      }),
    )
    .toHaveFocus();

  await userEvent.keyboard('{ArrowRight}{Enter}');

  await expect.element(from).toHaveValue('3 Dec 2026, 09:30');
  // Long enough for a calendar that closes to have gone.
  await new Promise((resolve) => setTimeout(resolve, 300));
  await expect.element(times).toBeVisible();
});

it('turns a preset off when a date is picked', async () => {
  const { range, from } = await renderRangeState('Preset on');

  await from.click();
  await range.getByRole('option', { name: '10:00' }).click();

  await expect
    .element(range.getByRole('button', { name: 'Last 7 days' }))
    .toHaveAttribute('aria-pressed', 'false');
});

it('turns a preset off when a date is typed, keeping the date', async () => {
  const { range, from } = await renderRangeState('Preset on');
  const preset = range.getByRole('button', { name: 'Last 7 days' });
  await expect.element(preset).toHaveAttribute('aria-pressed', 'true');

  await from.fill('3 Dec 2026, 09:17');
  await userEvent.tab();

  await expect.element(preset).toHaveAttribute('aria-pressed', 'false');
  await expect.element(from).toHaveValue('3 Dec 2026, 09:17');
});

it('clears both dates when a preset is pressed, one preset at a time, and turns it off on a second press', async () => {
  const { range, from, to } = await renderRangeState('Both ends');
  const week = range.getByRole('button', { name: 'Last 7 days' });
  const month = range.getByRole('button', { name: 'Last 30 days' });

  await week.click();

  await expect.element(week).toHaveAttribute('aria-pressed', 'true');
  await expect.element(from).toHaveValue('');
  await expect.element(to).toHaveValue('');

  await month.click();

  await expect.element(month).toHaveAttribute('aria-pressed', 'true');
  await expect.element(week).toHaveAttribute('aria-pressed', 'false');

  await month.click();

  await expect.element(month).toHaveAttribute('aria-pressed', 'false');
});

it('describes "To" with the error of a range that ends before it starts', async () => {
  const { from, to } = await renderRangeState('Invalid');

  await expect.element(to).toHaveAttribute('aria-invalid', 'true');
  await expect
    .element(to)
    .toHaveAccessibleDescription('Must be on or after the start.');
  await expect.element(from).not.toHaveAttribute('aria-invalid');
});

it('shows the error once a "From" after "To" has been typed, on Enter', async () => {
  const { range, from, to } = await renderRangeState('Both ends');
  await from.click();
  await expect
    .element(range.getByRole('listbox', { name: 'Time' }))
    .toBeVisible();
  await from.fill('10 Dec 2026, 08:01');

  await userEvent.keyboard('{Enter}');

  await expect
    .element(to)
    .toHaveAccessibleDescription('Must be on or after the start.');
  await expect.element(from).toHaveValue('10 Dec 2026, 08:01');
});

it('keeps the error when the User reopens the calendar and presses Enter without typing', async () => {
  const { range, from, to } = await renderRangeState('Both ends');
  const times = range.getByRole('listbox', { name: 'Time' });
  await from.fill('10 Dec 2026, 08:01');
  await userEvent.tab();
  await expect.element(to).toHaveAttribute('aria-invalid', 'true');
  await from.click();
  await expect.element(times).toBeVisible();

  await userEvent.keyboard('{Enter}');

  await expect.element(times).not.toBeInTheDocument();
  await expect.element(from).toHaveFocus();
  await expect.element(from).toHaveValue('10 Dec 2026, 08:01');
  await expect.element(to).toHaveAttribute('aria-invalid', 'true');
});

it('shows no error while "To" is still being typed, and shows it on leaving', async () => {
  const { from, to } = await renderRangeState('Both ends');

  // Half a date, which already reads as one in 2020.
  await to.fill('20 Dec 20');

  await expect.element(to).toHaveValue('20 Dec 20');
  await expect.element(to).not.toHaveAttribute('aria-invalid');

  await userEvent.tab();

  await expect.element(to).toHaveAttribute('aria-invalid', 'true');
  await expect.element(from).not.toHaveAttribute('aria-invalid');
});

it('describes a range with its hint, and disables every control of a disabled one', async () => {
  const { range, from, to } = await renderRangeState('Disabled');

  await expect
    .element(range)
    .toHaveAccessibleDescription('Pick a preset, or one or both dates.');
  await expect.element(from).toBeDisabled();
  await expect.element(to).toBeDisabled();
  await expect
    .element(range.getByRole('button', { name: 'Last 7 days' }))
    .toBeDisabled();
});

it('names the "More filters" button for how many of its filters are set', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const controls = screen.getByRole('region', { name: 'List controls' });

  await expect
    .element(controls.getByRole('button', { name: 'More filters' }))
    .toHaveTextContent('More filters');
  await expect
    .element(controls.getByRole('button', { name: 'More filters, 2 set' }))
    .toMatchTextContent('More filters · 2');
});

it('keeps the filters modal open on Apply when "To" is on a day before "From", with focus on "To"', async () => {
  const { modal, applied, from, to } = await openFilters();
  await from.fill('3 Dec 2026, 09:00');
  await to.fill('2 Dec 2026, 09:00');

  await modal.getByRole('button', { name: 'Apply' }).click();

  await expect
    .element(to)
    .toHaveAccessibleDescription('Must be on or after the start.');
  await expect.element(to).toHaveFocus();
  await expect.element(to).toHaveValue('2 Dec 2026, 09:00');
  await expectStaysOpen(modal);
  await expect.element(applied).not.toBeInTheDocument();
});

it('refuses a "To" before "From" typed without its time', async () => {
  const { modal, from, to } = await openFilters();
  await from.fill('3 Dec 2026, 09:00');
  await to.fill('2 Dec 2026');

  await modal.getByRole('button', { name: 'Apply' }).click();

  await expect
    .element(to)
    .toHaveAccessibleDescription('Must be on or after the start.');
  await expectStaysOpen(modal);
});

it('accepts a "To" typed as the same minute as a picked "From"', async () => {
  const { modal, appliedOn, applied, from, to } = await openFilters();
  await from.click();
  await appliedOn.getByRole('option', { name: '10:00' }).click();
  await expect.element(from).not.toHaveValue('');
  const picked = from.element();
  if (!(picked instanceof HTMLInputElement)) {
    throw new Error('"From" is not an input');
  }
  await to.fill(picked.value);

  await modal.getByRole('button', { name: 'Apply' }).click();

  await expect.element(modal).not.toBeInTheDocument();
  await expect.element(applied).toBeVisible();
});

it('applies a range whose ends are equal, on Enter in a field, and closes', async () => {
  const { opener, modal, applied, from, to } = await openFilters();
  await from.fill('3 Dec 2026, 09:17');
  await to.fill('3 Dec 2026, 09:17');

  await userEvent.keyboard('{Enter}');

  await expect.element(modal).not.toBeInTheDocument();
  await expect
    .element(applied)
    .toHaveTextContent(
      'Applied On from 3 Dec 2026, 09:17 to 3 Dec 2026, 09:17; Last Updated any',
    );
  await expect.element(opener).toHaveFocus();
});

it('closes only the calendar on Enter, keeping focus in the field, so a second Enter applies', async () => {
  const { modal, appliedOn, applied, from } = await openFilters();
  const times = appliedOn.getByRole('listbox', { name: 'Time' });
  await from.click();
  await expect.element(times).toBeVisible();
  await from.fill('3 Dec 2026, 09:00');

  await userEvent.keyboard('{Enter}');

  await expect.element(times).not.toBeInTheDocument();
  await expect.element(from).toHaveFocus();
  await expectStaysOpen(modal);
  await userEvent.keyboard('{End}{Backspace}5');
  await expect.element(from).toHaveValue('3 Dec 2026, 09:05');

  await userEvent.keyboard('{Enter}');

  await expect.element(modal).not.toBeInTheDocument();
  await expect
    .element(applied)
    .toHaveTextContent('Applied On from 3 Dec 2026, 09:05; Last Updated any');
});

it('leaves an empty field empty when Enter closes its calendar', async () => {
  const { modal, appliedOn, applied, from } = await openFilters();
  const times = appliedOn.getByRole('listbox', { name: 'Time' });
  await from.click();
  await expect.element(times).toBeVisible();

  await userEvent.keyboard('{Enter}');

  await expect.element(times).not.toBeInTheDocument();
  await expect.element(from).toHaveFocus();
  await expect.element(from).toHaveValue('');

  await userEvent.keyboard('{Enter}');

  await expect.element(modal).not.toBeInTheDocument();
  await expect
    .element(applied)
    .toHaveTextContent('Applied On any; Last Updated any');
});

it('empties the draft with Clear, applying nothing and staying open', async () => {
  const { modal, applied, appliedOn, from, to } = await openFilters();
  const lastUpdated = modal.getByRole('group', { name: 'Last Updated' });
  await appliedOn.getByRole('button', { name: 'Last 7 days' }).click();
  await getEnds(lastUpdated).from.fill('4 Dec 2026, 10:00');
  await getEnds(lastUpdated).to.fill('3 Dec 2026, 10:00');
  await modal.getByRole('button', { name: 'Apply' }).click();
  await expect
    .element(getEnds(lastUpdated).to)
    .toHaveAttribute('aria-invalid', 'true');

  await modal.getByRole('button', { name: 'Clear' }).click();

  await expect
    .element(appliedOn.getByRole('button', { name: 'Last 7 days' }))
    .toHaveAttribute('aria-pressed', 'false');
  await expect.element(from).toHaveValue('');
  await expect.element(to).toHaveValue('');
  await expect.element(getEnds(lastUpdated).from).toHaveValue('');
  await expect.element(getEnds(lastUpdated).to).toHaveValue('');
  await expect
    .element(getEnds(lastUpdated).to)
    .not.toHaveAttribute('aria-invalid');
  await expectStaysOpen(modal);
  await expect.element(applied).not.toBeInTheDocument();
});

it.each(Object.entries(discards))(
  'closes the filters modal with %s without asking, and forgets the draft',
  async (_, discard) => {
    const { screen, opener, modal, applied, from } = await openFilters();
    await from.fill('3 Dec 2026, 09:00');

    await discard(modal);

    await expect.element(modal).not.toBeInTheDocument();
    await expect
      .element(getDiscardConfirmation(screen))
      .not.toBeInTheDocument();
    await expect.element(applied).not.toBeInTheDocument();
    await expect.element(opener).toHaveFocus();

    await opener.click();

    await expect.element(from).toHaveValue('');
  },
);

it('shows a calendar opened in the filters modal whole, and Escape closes only the calendar', async () => {
  // The calendar has to hang out over the modal's edge, which could clip it.
  await setViewport({ width: 1024, height: 640 });
  const { modal, to } = await openFilters();
  await to.fill('3 Dec 2026, 09:00');

  await to.click();

  const times = modal.getByRole('listbox', { name: 'Time' });
  await expect.element(times).toBeInViewport({ ratio: 1 });
  await expect
    .element(modal.getByRole('rowgroup', { name: 'Month December, 2026' }))
    .toBeInViewport({ ratio: 1 });

  await userEvent.keyboard('{Escape}');

  await expect.element(times).not.toBeInTheDocument();
  await expectStaysOpen(modal);
});

it('gives each button of the filters modal a row of its own, all equally wide, once they no longer fit on one', async () => {
  await setViewport({ width: 220, height: 896 });
  const { modal, appliedOn } = await openFilters();
  const presets = getPresets(appliedOn);
  const footerButtons = getFooterButtons(modal);

  for (const buttons of [presets, footerButtons]) {
    await expect.poll(() => countRows(buttons)).toBe(3);
    expect(countWidths(buttons)).toBe(1);
  }

  await setViewport({ width: 414, height: 896 });

  for (const buttons of [presets, footerButtons]) {
    await expect.poll(() => countRows(buttons)).toBe(1);
  }
});

it.each([320, 350])(
  "keeps the filters modal's buttons on one line in a %ipx wide window",
  async (width) => {
    await setViewport({ width });
    await document.fonts.ready;
    const { modal } = await openFilters();
    // Buttons that don't fit are stacked once the modal has been laid out.
    await waitTwoFrames();

    expect(countRows(getFooterButtons(modal))).toBe(1);
  },
);
