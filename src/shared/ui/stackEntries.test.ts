import { expect, it } from 'vitest';

import {
  finishAnimation,
  toStillEntries,
  updateEntries,
} from './stackEntries.ts';

function toItems(keys: string) {
  return [...keys].map((key) => ({ key, content: key }));
}

function describeEntries(entries: ReturnType<typeof toStillEntries>) {
  return entries.map(({ key, phase }) => `${key} ${phase}`);
}

it('starts with every item still', () => {
  expect(describeEntries(toStillEntries(toItems('ab')))).toEqual([
    'a still',
    'b still',
  ]);
});

it.for([
  {
    change: 'an added item',
    from: 'ab',
    to: 'abc',
    expected: ['a still', 'b still', 'c entering'],
  },
  {
    change: 'a removed first item',
    from: 'abc',
    to: 'bc',
    expected: ['a leaving', 'b still', 'c still'],
  },
  {
    change: 'two removed in a row',
    from: 'abcd',
    to: 'ad',
    expected: ['a still', 'b leaving', 'c leaving', 'd still'],
  },
  {
    change: 'the last one replaced',
    from: 'a',
    to: 'b',
    expected: ['a leaving', 'b entering'],
  },
])('keeps a leaving item in its place: $change', ({ from, to, expected }) => {
  const entries = updateEntries({
    entries: toStillEntries(toItems(from)),
    items: toItems(to),
  });

  expect(describeEntries(entries)).toEqual(expected);
});

it('brings back an item that returns while it is leaving', () => {
  const leaving = updateEntries({
    entries: toStillEntries(toItems('ab')),
    items: toItems('b'),
  });

  const entries = updateEntries({ entries: leaving, items: toItems('ab') });

  expect(describeEntries(entries)).toEqual(['a entering', 'b still']);
});

it('takes an item off once it has left, and stills one that has entered', () => {
  const entries = updateEntries({
    entries: toStillEntries(toItems('a')),
    items: toItems('b'),
  });

  const withoutA = finishAnimation({ entries, key: 'a' });

  expect(describeEntries(withoutA)).toEqual(['b entering']);
  expect(
    describeEntries(finishAnimation({ entries: withoutA, key: 'b' })),
  ).toEqual(['b still']);
});
