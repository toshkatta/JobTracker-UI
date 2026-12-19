import { format, startOfMinute } from 'date-fns';

// One fixed format everywhere, never the browser's locale, with the month as a
// word so day and month can't be misread.
const DATE_FORMAT = 'd MMM yyyy';
// Also how the date-time field reads what is typed into it.
export const DATE_TIME_FORMAT = 'd MMM yyyy, HH:mm';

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

// A default of "now" that a slightly fast clock can't put in the future.
export function roundDownToMinute(date: Date): Date {
  return startOfMinute(date);
}
