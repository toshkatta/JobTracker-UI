import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from 'vitest';

import {
  addMinutes,
  formatDate,
  formatDateTime,
  formatMinuteInstant,
  parseInstant,
  parseMinuteInstant,
  parseTypedDateTime,
  roundDownToMinute,
  subtractDays,
  subtractMonths,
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
    expect(parseTypedDateTime('3 Dec 2026, 01:30')?.getTime()).toBe(
      new Date(2026, 11, 3, 1, 30).getTime(),
    );
  });

  it('rounds a moment down to the start of its minute', () => {
    expect(
      roundDownToMinute(parseInstant('2026-12-02T23:30:59.999Z')).toISOString(),
    ).toBe('2026-12-02T23:30:00.000Z');
  });

  it('writes a moment as its UTC minute', () => {
    expect(formatMinuteInstant(parseInstant('2026-12-02T23:30:59.999Z'))).toBe(
      '2026-12-02T23:30Z',
    );
  });

  it('reads a UTC minute as that moment', () => {
    expect(parseMinuteInstant('2026-12-02T23:30Z')?.getTime()).toBe(
      Date.UTC(2026, 11, 2, 23, 30),
    );
  });

  it('adds minutes over the end of a day', () => {
    const lastMinute = new Date(2026, 11, 2, 23, 59);

    expect(addMinutes({ date: lastMinute, minutes: 1 })).toEqual(
      new Date(2026, 11, 3),
    );
  });

  // Both zones put their clocks back in the 30 days before.
  it('goes back days to the same time of day, though the clocks changed between', () => {
    const date = new Date(2026, 10, 10, 9, 30);

    expect(subtractDays({ date, days: 30 })).toEqual(
      new Date(2026, 9, 11, 9, 30),
    );
  });

  it('goes back months to the last day of a shorter month', () => {
    const date = new Date(2026, 4, 31, 9, 30);

    expect(subtractMonths({ date, months: 3 })).toEqual(
      new Date(2026, 1, 28, 9, 30),
    );
  });
});

it.each([
  '',
  'yesterday',
  '2026-12-02',
  '2026-12-02T23:30',
  '2026-12-02T23:30:00Z',
  '2026-12-02T23:30+02:00',
  '2026-02-30T08:00Z',
  '2026-12-02T24:00Z',
])('reads nothing from %j, which is not a UTC minute', (text) => {
  expect(parseMinuteInstant(text)).toBeUndefined();
});

it('writes a single-digit day without a leading zero', () => {
  expect(formatDate(new Date(2026, 0, 5, 12))).toBe('5 Jan 2026');
});

it('writes a morning hour with a leading zero', () => {
  expect(formatDateTime(new Date(2026, 0, 5, 9, 5))).toBe('5 Jan 2026, 09:05');
});

describe.each([
  '2 Dec 2026',
  '2 December 2026',
  '2.12.2026',
  '2/12/2026',
  '2026-12-02',
  '02 Dec 2026',
  '02.12.2026',
  '02/12/2026',
  '2026-12-2',
  '2 dec 2026',
  '2 DECEMBER 2026',
  ' 2.12.2026 ',
  '2 Dec 26',
  '2.12.26',
  '2/12/26',
])('a typed "%s"', (text) => {
  it('is 2 December 2026 at 00:00', () => {
    expect(parseTypedDateTime(text)).toEqual(new Date(2026, 11, 2));
  });

  it.each([' 09:30', ',09:30', ', 09:30', ' 9:30', ', 9:30'])(
    'followed by "%s" is that day at 09:30',
    (time) => {
      expect(parseTypedDateTime(`${text.trimEnd()}${time}`)).toEqual(
        new Date(2026, 11, 2, 9, 30),
      );
    },
  );
});

it.each([
  { text: '1.2.2026', date: new Date(2026, 1, 1) },
  { text: '2026-1-2', date: new Date(2026, 0, 2) },
  { text: '15 May 2026', date: new Date(2026, 4, 15) },
  { text: '29 Feb 2028', date: new Date(2028, 1, 29) },
  { text: '1 Dec 2026, 0:00', date: new Date(2026, 11, 1) },
  { text: '1 Dec 2026, 23:59', date: new Date(2026, 11, 1, 23, 59) },
  { text: '1 Jan 1970', date: new Date(1970, 0, 1) },
  { text: '1 Dec 00', date: new Date(2000, 11, 1) },
  { text: '1 Dec 99', date: new Date(2099, 11, 1) },
])('reads a typed "$text" as that day', ({ text, date }) => {
  expect(parseTypedDateTime(text)).toEqual(date);
});

it.each([
  '',
  'yesterday',
  '2026',
  '3 Dec',
  '3 Dec 202',
  '3 Dec 20260',
  '3 Dez 2026',
  '3 Decem 2026',
  '12/31/2026',
  '3.12/2026',
  '26-12-03',
  '0 Dec 2026',
  '32 Dec 2026',
  '31 Feb 2026, 09:30',
  '29 Feb 2026',
  '3.0.2026',
  '31 Dec 1969',
  '1 Dec 2026, 24:00',
  '1 Dec 2026, 23:60',
  '1 Dec 2026, 9:3',
  '1 Dec 2026, 9',
  '1 Dec 2026, 9.30am',
  '1 Dec 2026, 09:30 am',
  '1 Dec 2026, 09:30:15',
  '2026-12-01T09:30',
])('reads nothing from a typed "%s"', (text) => {
  expect(parseTypedDateTime(text)).toBeUndefined();
});

it('reads nothing from a typed time the clocks skip in spring', () => {
  vi.stubEnv('TZ', 'Europe/Sofia');
  onTestFinished(() => {
    vi.unstubAllEnvs();
  });

  expect(parseTypedDateTime('29 Mar 2026, 02:59')).toEqual(
    new Date(2026, 2, 29, 2, 59),
  );
  expect(parseTypedDateTime('29 Mar 2026, 03:00')).toBeUndefined();
  expect(parseTypedDateTime('29 Mar 2026, 03:59')).toBeUndefined();
  expect(parseTypedDateTime('29 Mar 2026, 04:00')).toEqual(
    new Date(2026, 2, 29, 4),
  );
});
