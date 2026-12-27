import {
  isRangeReversed,
  type DateTimeRange,
} from '@/shared/time/dateTimeRange.ts';
import {
  addMinutes,
  formatDateTime,
  formatMinuteInstant,
  parseMinuteInstant,
  roundDownToMinute,
} from '@/shared/time/instants.ts';

export const ANY_TIME = {
  preset: null,
  from: null,
  to: null,
} satisfies DateTimeRange;

export function isTimeRangeSet({
  preset,
  from,
  to,
}: DateTimeRange<string>): boolean {
  return preset !== null || from !== null || to !== null;
}

// A range's URL values, before each filter gives them its own param names.
// Dates are UTC, to the minute.
type TimeRangeSearch<Preset extends string> = {
  preset?: Preset;
  from?: string;
  to?: string;
};

// A preset wins over dates beside it. An end that is no instant drops out, and
// so do both ends of a range that starts after its end.
export function toTimeRange<Preset extends string>({
  preset,
  from,
  to,
}: TimeRangeSearch<Preset>): DateTimeRange<Preset> {
  if (preset !== undefined) {
    return { ...ANY_TIME, preset };
  }
  const ends = { from: toEnd(from), to: toEnd(to) };
  return isRangeReversed(ends) ? ANY_TIME : { preset: null, ...ends };
}

function toEnd(instant: string | undefined): Date | null {
  return instant === undefined ? null : (parseMinuteInstant(instant) ?? null);
}

export function toTimeRangeSearch<Preset extends string>({
  preset,
  from,
  to,
}: DateTimeRange<Preset>): TimeRangeSearch<Preset> {
  return {
    preset: preset ?? undefined,
    from: from === null ? undefined : formatMinuteInstant(from),
    to: to === null ? undefined : formatMinuteInstant(to),
  };
}

// The range as the API takes it. Its end is exclusive, so asking for the minute
// after "To" includes the whole of the one the User chose.
export function toTimeRangeBounds<Preset extends string>({
  range: { preset, from, to },
  presetBounds,
  now,
}: {
  range: DateTimeRange<Preset>;
  presetBounds: Record<Preset, (now: Date) => TimeBounds>;
  now: Date;
}): { from?: string; before?: string } {
  const bounds: TimeBounds =
    preset === null
      ? {
          from: from ?? undefined,
          before:
            to === null ? undefined : addMinutes({ date: to, minutes: 1 }),
        }
      : presetBounds[preset](roundDownToMinute(now));
  return {
    from: bounds.from?.toISOString(),
    before: bounds.before?.toISOString(),
  };
}

type TimeBounds = { from?: Date; before?: Date };

export function describeTimeRange<Preset extends string>({
  range: { preset, from, to },
  presetNames,
}: {
  range: DateTimeRange<Preset>;
  presetNames: Record<Preset, string>;
}): string | undefined {
  if (preset !== null) {
    return presetNames[preset];
  }
  if (from !== null && to !== null) {
    return `${formatDateTime(from)} – ${formatDateTime(to)}`;
  }
  if (from !== null) {
    return `from ${formatDateTime(from)}`;
  }
  return to === null ? undefined : `until ${formatDateTime(to)}`;
}
