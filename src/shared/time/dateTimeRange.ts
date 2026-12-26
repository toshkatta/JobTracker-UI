import { z } from 'zod';

// A named preset, such as the last 7 days, stands in for both ends, so while
// one is on they are null. An end left out is open.
export type DateTimeRange<Preset extends string = never> = {
  preset: Preset | null;
  from: Date | null;
  to: Date | null;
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
      from: z.date().nullable(),
      to: z.date().nullable(),
    })
    .refine((range) => !isRangeReversed(range), {
      path: ['to'],
      error: REVERSED_RANGE_ERROR,
    });
}

export function isRangeReversed({
  from,
  to,
}: Pick<DateTimeRange, 'from' | 'to'>) {
  return from !== null && to !== null && from > to;
}
