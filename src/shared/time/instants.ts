import {
  addMinutes as addMinutesTo,
  format,
  isValid,
  parse,
  startOfMinute,
  subDays,
  subMonths,
} from 'date-fns';

// One fixed format everywhere, never the browser's locale, with the month as a
// word so day and month can't be misread.
const DATE_FORMAT = 'd MMM yyyy';
export const DATE_TIME_FORMAT = 'd MMM yyyy, HH:mm';
// The time list of the date-time field.
export const TIME_FORMAT = 'HH:mm';

// The API sends UTC instants with up to microsecond precision; compare the
// parsed times, never the strings.
export function parseInstant(iso: string): Date {
  return new Date(iso);
}

// In the viewer's time zone, like every Date.
export function formatDate(date: Date): string {
  return format(date, DATE_FORMAT);
}

export function formatDateTime(date: Date): string {
  return format(date, DATE_TIME_FORMAT);
}

// The precision the app shows: a default of "now" isn't in the future on a
// slightly fast clock, and dates that look the same are equal.
export function roundDownToMinute(date: Date): Date {
  return startOfMinute(date);
}

// A UTC instant without seconds, `2026-12-01T08:00Z`, as the URL holds one.
export function formatMinuteInstant(date: Date): string {
  return `${date.toISOString().slice(0, -SECONDS_SUFFIX_LENGTH)}Z`;
}

const SECONDS_SUFFIX_LENGTH = ':00.000Z'.length;

// `undefined` for any other text. `Date` reads 30 February as 2 March, so only
// text that comes out as it went in is an instant.
export function parseMinuteInstant(text: string): Date | undefined {
  const date = new Date(text);
  return isValid(date) && formatMinuteInstant(date) === text ? date : undefined;
}

export function addMinutes({
  date,
  minutes,
}: {
  date: Date;
  minutes: number;
}): Date {
  return addMinutesTo(date, minutes);
}

// Days and months on the viewer's calendar: the time of day stays the same when
// the clocks change between, and a day the month lacks becomes its last one.
export function subtractDays({ date, days }: { date: Date; days: number }) {
  return subDays(date, days);
}

export function subtractMonths({
  date,
  months,
}: {
  date: Date;
  months: number;
}) {
  return subMonths(date, months);
}

// A date and time typed in the fixed format, in the viewer's time zone;
// `undefined` when the text isn't one.
export function parseDateTime(text: string): Date | undefined {
  const date = parse(text, DATE_TIME_FORMAT, new Date(0));
  return isValid(date) ? date : undefined;
}

// The date picker also accepts looser text of 8 characters or more, such as
// "2 Dec 2026". This accepts the same, so both read a typed date alike.
export function parseTypedDateTime(text: string): Date | undefined {
  const exact = parseDateTime(text);
  if (exact !== undefined || text.length < LOOSE_DATE_MIN_LENGTH) {
    return exact;
  }
  const loose = new Date(text);
  return isValid(loose) ? loose : undefined;
}

const LOOSE_DATE_MIN_LENGTH = 8;
