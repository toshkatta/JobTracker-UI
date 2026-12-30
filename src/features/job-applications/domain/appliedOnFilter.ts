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

// As the URL names them, so a bookmark keeps meaning "the last 7 days".
export const APPLIED_ON_PRESETS = [
  'last-7-days',
  'last-30-days',
  'last-3-months',
] as const;

export type AppliedOnPreset = (typeof APPLIED_ON_PRESETS)[number];

export type AppliedOnRange = DateTimeRange<AppliedOnPreset>;

export const appliedOnPresetNames = {
  'last-7-days': 'Last 7 days',
  'last-30-days': 'Last 30 days',
  'last-3-months': 'Last 3 months',
} satisfies Record<AppliedOnPreset, string>;

// For the filters modal, when either range's names don't fit on one line.
export const appliedOnPresetShortNames = {
  'last-7-days': '7 days',
  'last-30-days': '30 days',
  'last-3-months': '3 months',
} satisfies Record<AppliedOnPreset, string>;

export const appliedOnRangeSchema =
  createDateTimeRangeSchema(APPLIED_ON_PRESETS);

export type AppliedOnSearch = {
  applied?: AppliedOnPreset;
  appliedFrom?: string;
  appliedTo?: string;
};

export function toAppliedOnRange({
  applied,
  appliedFrom,
  appliedTo,
}: AppliedOnSearch): AppliedOnRange {
  return toTimeRange({ preset: applied, from: appliedFrom, to: appliedTo });
}

export function toAppliedOnSearch(range: AppliedOnRange): AppliedOnSearch {
  const { preset, from, to } = toTimeRangeSearch(range);
  return { applied: preset, appliedFrom: from, appliedTo: to };
}

export function toAppliedOnBounds({
  range,
  now,
}: {
  range: AppliedOnRange;
  now: Date;
}): { appliedOnFrom?: string; appliedOnBefore?: string } {
  const { from, before } = toTimeRangeBounds({ range, presetBounds, now });
  return { appliedOnFrom: from, appliedOnBefore: before };
}

const presetBounds = {
  'last-7-days': (now) => ({ from: subtractDays({ date: now, days: 7 }) }),
  'last-30-days': (now) => ({ from: subtractDays({ date: now, days: 30 }) }),
  'last-3-months': (now) => ({
    from: subtractMonths({ date: now, months: 3 }),
  }),
} satisfies Record<AppliedOnPreset, (now: Date) => { from: Date }>;

export function describeAppliedOn(range: AppliedOnRange): string | undefined {
  return describeTimeRange({ range, presetNames: appliedOnPresetNames });
}
