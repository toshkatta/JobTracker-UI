import { expect, it } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';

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
