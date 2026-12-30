import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { describeQuietTime } from './quietTime.ts';

// The clocks went back in the two weeks before it, in both time zones below.
const NOW = new Date('2026-11-01T12:00:00Z');

const OVER_TWO_WEEKS_AGO = '2026-10-05T12:00:00Z';

describe.each(['Europe/Sofia', 'America/New_York'])('in %s', (timeZone) => {
  beforeEach(() => {
    vi.stubEnv('TZ', timeZone);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    {
      age: 'exactly 14 days',
      updatedAt: '2026-10-18T12:00:00Z',
      text: '14 days ago',
    },
    {
      age: '15 days less a minute',
      updatedAt: '2026-10-17T12:01:00Z',
      text: '14 days ago',
    },
    {
      age: '15 days',
      updatedAt: '2026-10-17T12:00:00Z',
      text: '15 days ago',
    },
  ])(
    'says "$text" when it was last updated $age before now',
    ({ updatedAt, text }) => {
      expect(
        describeQuietTime({ status: 'APPLIED', updatedAt, now: NOW }),
      ).toBe(text);
    },
  );

  it.each([
    {
      time: '14 days less a minute before now',
      updatedAt: '2026-10-18T12:01:00Z',
    },
    {
      time: 'slightly after now, by a fast server clock',
      updatedAt: '2026-11-01T12:00:05Z',
    },
  ])('says nothing when it was last updated $time', ({ updatedAt }) => {
    expect(
      describeQuietTime({ status: 'APPLIED', updatedAt, now: NOW }),
    ).toBeUndefined();
  });
});

it.each(['APPLIED', 'INTERVIEW'] as const)(
  'says how long ago one at %s was last updated, past two weeks',
  (status) => {
    expect(
      describeQuietTime({ status, updatedAt: OVER_TWO_WEEKS_AGO, now: NOW }),
    ).toBe('27 days ago');
  },
);

it.each(['OFFER', 'ACCEPTED', 'REJECTED', 'WITHDRAWN'] as const)(
  'says nothing about one at %s, past two weeks',
  (status) => {
    expect(
      describeQuietTime({ status, updatedAt: OVER_TWO_WEEKS_AGO, now: NOW }),
    ).toBeUndefined();
  },
);
