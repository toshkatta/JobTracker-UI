import { expect, it, onTestFinished } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';

import { renderRoute } from '@/test/renderRoute.tsx';
import { setViewport } from '@/test/viewport.ts';

const APPLIED_ON = {
  region: 'Date-time field',
  state: 'Filled',
  name: 'Applied On',
};
const RANGE_FROM = {
  region: 'Date-time range field',
  state: 'Both ends',
  name: 'From',
};
const FIELDS = [APPLIED_ON, RANGE_FROM, { ...RANGE_FROM, name: 'To' }];

async function renderField({ region, state, name }: typeof APPLIED_ON) {
  const screen = await renderRoute({ url: '/style-guide' });
  const field = screen
    .getByRole('region', { name: region })
    .getByRole('group', { name: state })
    .getByRole('textbox', { name });
  await expect.element(field).toBeVisible();
  const calendar = screen.getByRole('dialog', { name: 'Choose Date and Time' });
  return { field, calendar };
}

// WCAG AA, for text of this size.
const READABLE_CONTRAST = 4.5;

function getBackground(locator: Locator) {
  return getComputedStyle(locator.element()).backgroundColor;
}

function getBox(locator: Locator) {
  return locator.element().getBoundingClientRect();
}

function getVerticalCentre(locator: Locator) {
  const { top, height } = getBox(locator);
  return top + height / 2;
}

// WCAG's contrast ratio of an element's text on its own background.
function getContrast(locator: Locator) {
  const { color, backgroundColor } = getComputedStyle(locator.element());
  const [darker = 0, lighter = 0] = [color, backgroundColor]
    .map(getLuminance)
    .toSorted((a, b) => a - b);
  return (lighter + 0.05) / (darker + 0.05);
}

function getLuminance(color: string) {
  const [red = 0, green = 0, blue = 0] = (color.match(/[\d.]+/g) ?? [])
    .map((channel) => Number(channel) / 255)
    .map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

it.for(FIELDS)(
  'starts the week on Monday in the calendar of "$name" ($region)',
  async (place) => {
    const { field, calendar } = await renderField(place);

    await field.click();

    await expect
      .element(calendar.getByRole('columnheader').first())
      .toMatchTextContent(/^Monday/);
  },
);

it.for(
  [320, 350].flatMap((width) =>
    FIELDS.flatMap((place) =>
      (['below', 'above'] as const).map((side) => ({ ...place, width, side })),
    ),
  ),
)(
  'keeps the whole calendar of "$name" ($region) inside a window $width wide, $side the field',
  async ({ width, side, ...place }) => {
    await setViewport({ width });
    const { field, calendar } = await renderField(place);
    field.element().scrollIntoView({
      block: side === 'below' ? 'start' : 'end',
    });

    await field.click();

    await expect.element(calendar).toBeInViewport({ ratio: 1 });
    // Under a full-width field it keeps the field's own margins.
    const { left, right, top } = getBox(calendar);
    const fieldBox = getBox(field);
    expect(left).toBeGreaterThanOrEqual(fieldBox.left);
    expect(right).toBeLessThanOrEqual(fieldBox.right);
    expect(top < fieldBox.top).toBe(side === 'above');
    await expect
      .element(calendar.getByRole('listbox', { name: 'Time' }))
      .toBeInViewport({ ratio: 1 });
  },
);

it("centres the month's name and the arrow beside it on one line", async () => {
  const { field, calendar } = await renderField(APPLIED_ON);

  await field.click();

  const arrow = calendar.getByRole('button', { name: 'Previous Month' });
  await expect.element(arrow).toBeVisible();
  expect(
    Math.abs(
      getVerticalCentre(arrow) -
        getVerticalCentre(calendar.getByRole('heading')),
    ),
  ).toBeLessThan(1);
});

it.for(['light', 'dark'])(
  'keeps the picked day and time readable in the %s theme, at rest, under the pointer and with keyboard focus',
  async (theme) => {
    document.documentElement.dataset.theme = theme;
    onTestFinished(() => {
      delete document.documentElement.dataset.theme;
    });
    const { field, calendar } = await renderField(APPLIED_ON);
    await field.click();
    const day = calendar.getByRole('gridcell', { selected: true });
    const time = calendar.getByRole('option', { selected: true });
    await expect.element(day).toBeVisible();

    for (const picked of [day, time]) {
      expect(getContrast(picked)).toBeGreaterThan(READABLE_CONTRAST);
      await picked.hover();
      expect(getContrast(picked)).toBeGreaterThan(READABLE_CONTRAST);
    }

    await userEvent.keyboard('{ArrowDown}');
    await expect.element(day).toHaveFocus();
    expect(getContrast(day)).toBeGreaterThan(READABLE_CONTRAST);

    await field.hover();
    await userEvent.tab();
    await expect.element(time).toHaveFocus();
    expect(getContrast(time)).toBeGreaterThan(READABLE_CONTRAST);
  },
);

it("fades the days that can't be picked, not those of another month", async () => {
  const { field, calendar } = await renderField(RANGE_FROM);

  await field.click();

  const otherMonth = calendar.getByRole('gridcell', {
    name: 'Choose Monday, November 30th, 2026',
  });
  const unavailable = calendar.getByRole('gridcell', {
    name: 'Not available Friday, December 11th, 2026',
  });
  await expect.element(otherMonth).toHaveStyle({ opacity: '1' });
  await expect.element(unavailable).not.toHaveStyle({ opacity: '1' });
});

it("changes how a day looks under the pointer only when it can be picked, and keeps a range's band there", async () => {
  const { field, calendar } = await renderField(RANGE_FROM);
  await field.click();
  const unavailable = calendar.getByRole('gridcell', {
    name: 'Not available Friday, December 11th, 2026',
  });
  const outsideRange = calendar.getByRole('gridcell', {
    name: 'Choose Monday, November 30th, 2026',
  });
  const inRange = calendar.getByRole('gridcell', {
    name: 'Choose Friday, December 4th, 2026',
  });
  await expect.element(inRange).toBeVisible();
  const unavailableAtRest = getBackground(unavailable);
  const outsideRangeAtRest = getBackground(outsideRange);

  await unavailable.hover();
  expect(getBackground(unavailable)).toBe(unavailableAtRest);

  await outsideRange.hover();
  const highlighted = getBackground(outsideRange);
  expect(highlighted).not.toBe(outsideRangeAtRest);

  await inRange.hover();
  expect(getBackground(inRange)).not.toBe(highlighted);
});

it("keeps a typed day that can't be picked as it is under the pointer", async () => {
  const { field, calendar } = await renderField({
    ...RANGE_FROM,
    state: 'Invalid',
  });
  await field.click();
  const day = calendar.getByRole('gridcell', {
    name: 'Not available Thursday, December 10th, 2026',
  });
  await expect.element(day).toHaveAttribute('aria-selected', 'true');
  const atRest = getBackground(day);

  await day.hover();

  expect(getBackground(day)).toBe(atRest);
});
