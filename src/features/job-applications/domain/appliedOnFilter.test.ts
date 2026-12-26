import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ANY_APPLIED_ON,
  describeAppliedOn,
  toAppliedOnBounds,
} from './appliedOnFilter.ts';

// Half a minute in, so a bound that isn't rounded to the minute shows.
const NOW = new Date('2026-12-15T10:30:30.500Z');

const FROM = new Date('2026-12-01T08:00Z');
const TO = new Date('2026-12-10T15:00Z');

describe.each([
  {
    timeZone: 'Europe/Sofia',
    rangeText: '1 Dec 2026, 10:00 – 10 Dec 2026, 17:00',
    fromText: 'from 1 Dec 2026, 10:00',
    toText: 'until 10 Dec 2026, 17:00',
  },
  {
    timeZone: 'America/New_York',
    rangeText: '1 Dec 2026, 03:00 – 10 Dec 2026, 10:00',
    fromText: 'from 1 Dec 2026, 03:00',
    toText: 'until 10 Dec 2026, 10:00',
  },
])('in $timeZone', ({ timeZone, rangeText, fromText, toText }) => {
  beforeEach(() => {
    vi.stubEnv('TZ', timeZone);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    { preset: 'last-7-days', appliedOnFrom: '2026-12-08T10:30:00.000Z' },
    { preset: 'last-30-days', appliedOnFrom: '2026-11-15T10:30:00.000Z' },
  ] as const)(
    'asks for $preset from that long before now, to the minute, with no end',
    ({ preset, appliedOnFrom }) => {
      expect(
        toAppliedOnBounds({ range: { ...ANY_APPLIED_ON, preset }, now: NOW }),
      ).toEqual({ appliedOnFrom });
    },
  );

  it('asks for the last 3 months from the same day and time 3 calendar months ago', () => {
    expect(
      toAppliedOnBounds({
        range: { ...ANY_APPLIED_ON, preset: 'last-3-months' },
        now: new Date(2026, 11, 15, 10, 30, 30),
      }),
    ).toEqual({ appliedOnFrom: new Date(2026, 8, 15, 10, 30).toISOString() });
  });

  it('asks for both ends to the minute: before the minute after "To"', () => {
    expect(
      toAppliedOnBounds({
        range: { preset: null, from: FROM, to: TO },
        now: NOW,
      }),
    ).toEqual({
      appliedOnFrom: '2026-12-01T08:00:00.000Z',
      appliedOnBefore: '2026-12-10T15:01:00.000Z',
    });
  });

  it('asks for the one minute both ends name when they are equal', () => {
    expect(
      toAppliedOnBounds({
        range: { preset: null, from: FROM, to: FROM },
        now: NOW,
      }),
    ).toEqual({
      appliedOnFrom: '2026-12-01T08:00:00.000Z',
      appliedOnBefore: '2026-12-01T08:01:00.000Z',
    });
  });

  it.each([
    {
      name: 'only a start',
      range: { ...ANY_APPLIED_ON, from: FROM },
      bounds: { appliedOnFrom: '2026-12-01T08:00:00.000Z' },
    },
    {
      name: 'only an end',
      range: { ...ANY_APPLIED_ON, to: TO },
      bounds: { appliedOnBefore: '2026-12-10T15:01:00.000Z' },
    },
    { name: 'no range', range: ANY_APPLIED_ON, bounds: {} },
  ])('leaves the other end open for $name', ({ range, bounds }) => {
    expect(toAppliedOnBounds({ range, now: NOW })).toEqual(bounds);
  });

  it("describes a range's ends in the User's time zone", () => {
    expect(describeAppliedOn({ preset: null, from: FROM, to: TO })).toBe(
      rangeText,
    );
    expect(describeAppliedOn({ ...ANY_APPLIED_ON, from: FROM })).toBe(fromText);
    expect(describeAppliedOn({ ...ANY_APPLIED_ON, to: TO })).toBe(toText);
  });
});

it.each([
  { preset: 'last-7-days', name: 'Last 7 days' },
  { preset: 'last-30-days', name: 'Last 30 days' },
  { preset: 'last-3-months', name: 'Last 3 months' },
] as const)('describes $preset by its name, "$name"', ({ preset, name }) => {
  expect(describeAppliedOn({ ...ANY_APPLIED_ON, preset })).toBe(name);
});

it('has nothing to describe without a range', () => {
  expect(describeAppliedOn(ANY_APPLIED_ON)).toBeUndefined();
});
