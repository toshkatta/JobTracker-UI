import { expect, it } from 'vitest';

import { createDateTimeRangeSchema } from './dateTimeRange.ts';

const NINE = new Date(2026, 11, 2, 9);
const TEN = new Date(2026, 11, 2, 10);

const rangeSchema = createDateTimeRangeSchema(['last-week']);

it.each([
  { name: 'no ends', from: null, to: null },
  { name: 'only a start', from: NINE, to: null },
  { name: 'only an end', from: null, to: NINE },
  { name: 'an end after the start', from: NINE, to: TEN },
  { name: 'equal ends', from: NINE, to: new Date(NINE) },
])('accepts a range with $name', ({ from, to }) => {
  const range = { preset: null, from, to };

  expect(rangeSchema.parse(range)).toEqual(range);
});

it('refuses an end before the start, naming the end', () => {
  const result = rangeSchema.safeParse({ preset: null, from: TEN, to: NINE });

  expect(result.error?.issues).toMatchObject([
    { path: ['to'], message: 'Must be on or after the start.' },
  ]);
});
