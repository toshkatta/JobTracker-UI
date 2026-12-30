import {
  addMinutes as addMinutesTo,
  format,
  isValid,
  startOfDay,
  startOfMinute,
  subDays,
  subMonths,
} from 'date-fns';

// One fixed format everywhere, never the browser's locale, with the month as a
// word so day and month can't be misread.
const DATE_FORMAT = 'd MMM yyyy';
const DATE_TIME_FORMAT = 'd MMM yyyy, HH:mm';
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

export function getStartOfDay(date: Date): Date {
  return startOfDay(date);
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

// A date typed day first, at 00:00 without a time, in the viewer's time zone.
// `undefined` for any other text: no part is guessed or dropped.
export function parseTypedDateTime(text: string): Date | undefined {
  const parts = TYPED_FORMATS.map(
    (typedFormat) => typedFormat.exec(text.trim())?.groups,
  ).find((groups) => groups !== undefined);
  if (parts === undefined) {
    return undefined;
  }
  const year =
    Number(parts.year) + (parts.year?.length === 2 ? TWO_DIGIT_YEAR_BASE : 0);
  const month = getMonthIndex(parts.month ?? '');
  const day = Number(parts.day);
  const hour = Number(parts.hour ?? 0);
  const minute = Number(parts.minute ?? 0);
  const date = new Date(year, month, day, hour, minute);
  // `Date` moves 31 Feb, 24:00 and an hour the clocks skip to another moment.
  const isAsTyped =
    date.getMonth() === month &&
    date.getDate() === day &&
    date.getHours() === hour &&
    date.getMinutes() === minute;
  return isAsTyped && year >= OLDEST_TYPED_YEAR ? date : undefined;
}

const TWO_DIGIT_YEAR_BASE = 2000;
const OLDEST_TYPED_YEAR = 1970;

const TYPED_TIME = String.raw`(?:(?:\s|,\s?)(?<hour>\d{1,2}):(?<minute>\d{2}))?`;
const TYPED_FORMATS = [
  String.raw`(?<day>\d{1,2})\s(?<month>[a-z]+)\s(?<year>\d{4}|\d{2})`,
  String.raw`(?<day>\d{1,2})(?<separator>[./])(?<month>\d{1,2})\k<separator>(?<year>\d{4}|\d{2})`,
  String.raw`(?<year>\d{4})-(?<month>\d{1,2})-(?<day>\d{1,2})`,
].map((typedDate) => new RegExp(`^${typedDate}${TYPED_TIME}$`, 'iu'));

// From a name, whole or its first three letters, or a number; NaN for other text.
function getMonthIndex(month: string): number {
  const name = month.toLowerCase();
  const index = MONTH_NAMES.findIndex(
    (monthName) => monthName === name || monthName.slice(0, 3) === name,
  );
  return index === -1 ? Number(month) - 1 : index;
}

const MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];
