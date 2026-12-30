import {
  createDateTimeRangeSchema,
  type DateTimeRange,
} from '@/shared/time/dateTimeRange.ts';
import { subtractDays, subtractMonths } from '@/shared/time/instants.ts';

import {
  describeTimeRange,
  toTimeRange,
  toTimeRangeBounds,
  toTimeRangeSearch,
} from './timeRangeFilter.ts';

// As the URL names them, so a bookmark keeps meaning "over a week ago".
export const LAST_UPDATED_PRESETS = [
  'over-1-week',
  'over-2-weeks',
  'over-1-month',
] as const;

export type LastUpdatedPreset = (typeof LAST_UPDATED_PRESETS)[number];

export type LastUpdatedRange = DateTimeRange<LastUpdatedPreset>;

export const lastUpdatedPresetNames = {
  'over-1-week': 'Over a week ago',
  'over-2-weeks': 'Over 2 weeks ago',
  'over-1-month': 'Over a month ago',
} satisfies Record<LastUpdatedPreset, string>;

// For the filters modal, when either range's names don't fit on one line.
export const lastUpdatedPresetShortNames = {
  'over-1-week': '> 1 week',
  'over-2-weeks': '> 2 weeks',
  'over-1-month': '> 1 month',
} satisfies Record<LastUpdatedPreset, string>;

export const lastUpdatedRangeSchema =
  createDateTimeRangeSchema(LAST_UPDATED_PRESETS);

export type LastUpdatedSearch = {
  updated?: LastUpdatedPreset;
  updatedFrom?: string;
  updatedTo?: string;
};

export function toLastUpdatedRange({
  updated,
  updatedFrom,
  updatedTo,
}: LastUpdatedSearch): LastUpdatedRange {
  return toTimeRange({ preset: updated, from: updatedFrom, to: updatedTo });
}

export function toLastUpdatedSearch(
  range: LastUpdatedRange,
): LastUpdatedSearch {
  const { preset, from, to } = toTimeRangeSearch(range);
  return { updated: preset, updatedFrom: from, updatedTo: to };
}

export function toLastUpdatedBounds({
  range,
  now,
}: {
  range: LastUpdatedRange;
  now: Date;
}): { updatedAtFrom?: string; updatedAtBefore?: string } {
  const { from, before } = toTimeRangeBounds({ range, presetBounds, now });
  return { updatedAtFrom: from, updatedAtBefore: before };
}

const presetBounds = {
  'over-1-week': (now) => ({ before: subtractDays({ date: now, days: 7 }) }),
  'over-2-weeks': (now) => ({ before: subtractDays({ date: now, days: 14 }) }),
  'over-1-month': (now) => ({
    before: subtractMonths({ date: now, months: 1 }),
  }),
} satisfies Record<LastUpdatedPreset, (now: Date) => { before: Date }>;

export function describeLastUpdated(
  range: LastUpdatedRange,
): string | undefined {
  return describeTimeRange({ range, presetNames: lastUpdatedPresetNames });
}
