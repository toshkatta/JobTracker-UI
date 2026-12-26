import {
  createDateTimeRangeSchema,
  isRangeReversed,
  type DateTimeRange,
} from '@/shared/time/dateTimeRange.ts';
import {
  addMinutes,
  formatDateTime,
  formatMinuteInstant,
  parseMinuteInstant,
  roundDownToMinute,
  subtractDays,
  subtractMonths,
} from '@/shared/time/instants.ts';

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

export const ANY_APPLIED_ON: AppliedOnRange = {
  preset: null,
  from: null,
  to: null,
};

export const appliedOnRangeSchema =
  createDateTimeRangeSchema(APPLIED_ON_PRESETS);

export function isAppliedOnSet({ preset, from, to }: AppliedOnRange): boolean {
  return preset !== null || from !== null || to !== null;
}

// The range as the URL holds it: a preset's name, or UTC instants to the minute.
export type AppliedOnSearch = {
  applied?: AppliedOnPreset;
  appliedFrom?: string;
  appliedTo?: string;
};

// A preset wins over dates beside it. An end that is no instant drops out, and
// so do both ends of a range that starts after its end.
export function toAppliedOnRange({
  applied,
  appliedFrom,
  appliedTo,
}: AppliedOnSearch): AppliedOnRange {
  if (applied !== undefined) {
    return { ...ANY_APPLIED_ON, preset: applied };
  }
  const ends = { from: toEnd(appliedFrom), to: toEnd(appliedTo) };
  return isRangeReversed(ends) ? ANY_APPLIED_ON : { preset: null, ...ends };
}

function toEnd(instant: string | undefined): Date | null {
  return instant === undefined ? null : (parseMinuteInstant(instant) ?? null);
}

export function toAppliedOnSearch({
  preset,
  from,
  to,
}: AppliedOnRange): AppliedOnSearch {
  return {
    applied: preset ?? undefined,
    appliedFrom: from === null ? undefined : formatMinuteInstant(from),
    appliedTo: to === null ? undefined : formatMinuteInstant(to),
  };
}

// The range as the API takes it. Its end is exclusive, so asking for the minute
// after "To" includes the whole of the one the User chose.
export function toAppliedOnBounds({
  range: { preset, from, to },
  now,
}: {
  range: AppliedOnRange;
  now: Date;
}): { appliedOnFrom?: string; appliedOnBefore?: string } {
  const start =
    preset === null ? from : presetStarts[preset](roundDownToMinute(now));
  const end = to === null ? null : addMinutes({ date: to, minutes: 1 });
  return {
    appliedOnFrom: start?.toISOString(),
    appliedOnBefore: end?.toISOString(),
  };
}

const presetStarts = {
  'last-7-days': (now) => subtractDays({ date: now, days: 7 }),
  'last-30-days': (now) => subtractDays({ date: now, days: 30 }),
  'last-3-months': (now) => subtractMonths({ date: now, months: 3 }),
} satisfies Record<AppliedOnPreset, (now: Date) => Date>;

export function describeAppliedOn({
  preset,
  from,
  to,
}: AppliedOnRange): string | undefined {
  if (preset !== null) {
    return appliedOnPresetNames[preset];
  }
  if (from !== null && to !== null) {
    return `${formatDateTime(from)} – ${formatDateTime(to)}`;
  }
  if (from !== null) {
    return `from ${formatDateTime(from)}`;
  }
  return to === null ? undefined : `until ${formatDateTime(to)}`;
}
