import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  formatDate,
  formatDateTime,
  parseDateTime,
  parseInstant,
  parseTypedDateTime,
  roundDownToMinute,
} from './instants.ts';

// Half past eleven at night in UTC is already the next day east of it.
const LATE_EVENING_UTC = '2026-12-02T23:30:00Z';

describe.each([
  {
    timeZone: 'Europe/Sofia',
    date: '3 Dec 2026',
    dateTime: '3 Dec 2026, 01:30',
  },
  {
    timeZone: 'America/New_York',
    date: '2 Dec 2026',
    dateTime: '2 Dec 2026, 18:30',
  },
])('in $timeZone', ({ timeZone, date, dateTime }) => {
  beforeEach(() => {
    vi.stubEnv('TZ', timeZone);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('reads an API instant as the same moment wherever the viewer is', () => {
    expect(parseInstant(LATE_EVENING_UTC).getTime()).toBe(
      Date.UTC(2026, 11, 2, 23, 30),
    );
  });

  it('reads an instant with microseconds to the millisecond', () => {
    expect(parseInstant('2026-12-02T23:30:00.123456Z').getTime()).toBe(
      Date.UTC(2026, 11, 2, 23, 30, 0, 123),
    );
  });

  it('reads equal moments written with different precision as equal', () => {
    expect(parseInstant('2026-12-02T23:30:00.000000Z').getTime()).toBe(
      parseInstant(LATE_EVENING_UTC).getTime(),
    );
  });

  it(`shows the date as "${date}", the day in the viewer's time zone`, () => {
    expect(formatDate(parseInstant(LATE_EVENING_UTC))).toBe(date);
  });

  it(`shows the date and time as "${dateTime}", on a 24-hour clock`, () => {
    expect(formatDateTime(parseInstant(LATE_EVENING_UTC))).toBe(dateTime);
  });

  it("reads a typed date and time as that moment in the viewer's time zone", () => {
    expect(parseDateTime('3 Dec 2026, 01:30')?.getTime()).toBe(
      new Date(2026, 11, 3, 1, 30).getTime(),
    );
  });

  it('rounds a moment down to the start of its minute', () => {
    expect(
      roundDownToMinute(parseInstant('2026-12-02T23:30:59.999Z')).toISOString(),
    ).toBe('2026-12-02T23:30:00.000Z');
  });
});

it('writes a single-digit day without a leading zero', () => {
  expect(formatDate(new Date(2026, 0, 5, 12))).toBe('5 Jan 2026');
});

it('writes a morning hour with a leading zero', () => {
  expect(formatDateTime(new Date(2026, 0, 5, 9, 5))).toBe('5 Jan 2026, 09:05');
});

it.each([
  '',
  '3 Dec 2026',
  '32 Dec 2026, 09:30',
  '3/12/2026 09:30',
  'tomorrow',
])(
  'reads nothing from %j, which is not a date and time in the fixed format',
  (text) => {
    expect(parseDateTime(text)).toBeUndefined();
  },
);

it.each([
  { text: '3 Dec 2026, 09:17', date: new Date(2026, 11, 3, 9, 17) },
  { text: '3 Dec 2026', date: new Date(2026, 11, 3) },
  { text: '3 Dec 2026 09:17', date: new Date(2026, 11, 3, 9, 17) },
])('reads a typed $text as the date picker does', ({ text, date }) => {
  expect(parseTypedDateTime(text)).toEqual(date);
});

it.each(['', '3 Dec', '2026', 'next Tuesday'])(
  'reads nothing from a typed %j',
  (text) => {
    expect(parseTypedDateTime(text)).toBeUndefined();
  },
);
