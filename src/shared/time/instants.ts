import { format, isValid, parse, startOfMinute } from 'date-fns';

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

// A date and time typed in the fixed format, in the viewer's time zone;
// `undefined` when the text isn't one.
export function parseDateTime(text: string): Date | undefined {
  const date = parse(text, DATE_TIME_FORMAT, new Date(0));
  return isValid(date) ? date : undefined;
}

// The date picker also takes a looser text, such as "2 Dec 2026", as long as
// it isn't short enough to be a date half typed; this reads what it reads.
export function parseTypedDateTime(text: string): Date | undefined {
  const exact = parseDateTime(text);
  if (exact !== undefined || text.length < LOOSE_DATE_MIN_LENGTH) {
    return exact;
  }
  const loose = new Date(text);
  return isValid(loose) ? loose : undefined;
}

const LOOSE_DATE_MIN_LENGTH = 8;
