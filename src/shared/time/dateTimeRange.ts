import { z } from 'zod';

// A named preset, such as the last 7 days, stands in for both ends, so while
// one is on they are null. An end left out is open.
export type DateTimeRange<Preset extends string = never> = {
  preset: Preset | null;
  from: Date | null;
  to: Date | null;
};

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
    .refine(({ from, to }) => from === null || to === null || from <= to, {
      path: ['to'],
      error: 'Must be on or after the start.',
    });
}
