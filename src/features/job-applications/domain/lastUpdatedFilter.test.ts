import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  describeLastUpdated,
  toLastUpdatedBounds,
} from './lastUpdatedFilter.ts';
import { ANY_TIME } from './timeRangeFilter.ts';

// Half a minute in, so a bound that isn't rounded to the minute shows.
const NOW = new Date('2026-12-15T10:30:30.500Z');

const FROM = new Date('2026-12-01T08:00Z');
const TO = new Date('2026-12-10T15:00Z');

describe.each(['Europe/Sofia', 'America/New_York'])('in %s', (timeZone) => {
  beforeEach(() => {
    vi.stubEnv('TZ', timeZone);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    { preset: 'over-1-week', updatedAtBefore: '2026-12-08T10:30:00.000Z' },
    { preset: 'over-2-weeks', updatedAtBefore: '2026-12-01T10:30:00.000Z' },
  ] as const)(
    'asks for $preset until that long before now, to the minute, with no start',
    ({ preset, updatedAtBefore }) => {
      expect(
        toLastUpdatedBounds({ range: { ...ANY_TIME, preset }, now: NOW }),
      ).toEqual({ updatedAtBefore });
    },
  );

  it('asks for over a month ago until the same day and time a calendar month ago', () => {
    expect(
      toLastUpdatedBounds({
        range: { ...ANY_TIME, preset: 'over-1-month' },
        now: new Date(2026, 9, 31, 10, 30, 30),
      }),
    ).toEqual({
      updatedAtBefore: new Date(2026, 8, 30, 10, 30).toISOString(),
    });
  });

  it('asks for both ends to the minute: before the minute after "To"', () => {
    expect(
      toLastUpdatedBounds({
        range: { preset: null, from: FROM, to: TO },
        now: NOW,
      }),
    ).toEqual({
      updatedAtFrom: '2026-12-01T08:00:00.000Z',
      updatedAtBefore: '2026-12-10T15:01:00.000Z',
    });
  });

  it('asks for the one minute both ends name when they are equal', () => {
    expect(
      toLastUpdatedBounds({
        range: { preset: null, from: FROM, to: FROM },
        now: NOW,
      }),
    ).toEqual({
      updatedAtFrom: '2026-12-01T08:00:00.000Z',
      updatedAtBefore: '2026-12-01T08:01:00.000Z',
    });
  });

  it.each([
    {
      name: 'only a start',
      range: { ...ANY_TIME, from: FROM },
      bounds: { updatedAtFrom: '2026-12-01T08:00:00.000Z' },
    },
    {
      name: 'only an end',
      range: { ...ANY_TIME, to: TO },
      bounds: { updatedAtBefore: '2026-12-10T15:01:00.000Z' },
    },
    { name: 'no range', range: ANY_TIME, bounds: {} },
  ])("leaves every end that isn't set open, for $name", ({ range, bounds }) => {
    expect(toLastUpdatedBounds({ range, now: NOW })).toEqual(bounds);
  });
});

it.each([
  { preset: 'over-1-week', name: 'Over a week ago' },
  { preset: 'over-2-weeks', name: 'Over 2 weeks ago' },
  { preset: 'over-1-month', name: 'Over a month ago' },
] as const)('describes $preset by its name, "$name"', ({ preset, name }) => {
  expect(describeLastUpdated({ ...ANY_TIME, preset })).toBe(name);
});
