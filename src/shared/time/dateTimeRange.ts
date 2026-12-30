import { z } from 'zod';

import {
  enteredDateTimeSchema,
  UNREADABLE_DATE_ERROR,
  type EnteredDateTime,
} from './enteredDateTime.ts';

// A named preset, such as the last 7 days, stands in for both ends, so while
// one is on they are null. An end left out is open.
export type DateTimeRange<Preset extends string = never> = {
  preset: Preset | null;
  from: Date | null;
  to: Date | null;
};

// The range as its field holds it: an end can be text that is no date.
export type EnteredDateTimeRange<Preset extends string = never> = {
  preset: Preset | null;
  from: EnteredDateTime;
  to: EnteredDateTime;
};

// Shown under "To", by the range field itself and by a form's schema.
export const REVERSED_RANGE_ERROR = 'Must be on or after the start.';

// Both ends belong to the range, so equal ones are a range of one moment.
export function createDateTimeRangeSchema<Preset extends string = never>(
  presets: readonly Preset[] = [],
) {
  return z
    .object({
      preset: z.enum(presets).nullable(),
      from: rangeEndSchema,
      to: rangeEndSchema,
    })
    .refine((range) => !isRangeReversed(range), {
      path: ['to'],
      error: REVERSED_RANGE_ERROR,
    });
}

const rangeEndSchema = enteredDateTimeSchema.pipe(
  z.date({ error: UNREADABLE_DATE_ERROR }).nullable(),
);

export function isRangeReversed({
  from,
  to,
}: Pick<DateTimeRange, 'from' | 'to'>) {
  return from !== null && to !== null && from > to;
}
