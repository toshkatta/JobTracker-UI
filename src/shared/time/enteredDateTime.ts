import { z } from 'zod';

import { formatDateTime, parseTypedDateTime } from './instants.ts';

// What a date-time field holds: null while empty, or the text as typed while it
// can't be read as a date.
export type EnteredDateTime = Date | string | null;

export const enteredDateTimeSchema = z.union([z.date(), z.string()]).nullable();

export const DATE_TIME_EXAMPLE = '2 Dec 2026, 09:30';

// Shown by the field itself, and by a form's schema.
export const UNREADABLE_DATE_ERROR = `Enter a date, like ${DATE_TIME_EXAMPLE}.`;

export function parseEnteredDateTime(text: string): EnteredDateTime {
  return text.trim() === '' ? null : (parseTypedDateTime(text) ?? text);
}

export function isUnreadable(entered: EnteredDateTime): entered is string {
  return typeof entered === 'string';
}

export function getEnteredDate(entered: EnteredDateTime): Date | null {
  return isUnreadable(entered) ? null : entered;
}

export function formatEnteredDateTime(entered: EnteredDateTime): string {
  if (entered === null) {
    return '';
  }
  return isUnreadable(entered) ? entered : formatDateTime(entered);
}
