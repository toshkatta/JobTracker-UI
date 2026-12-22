import { expect, it } from 'vitest';

import { isNoteUpdated } from './noteUpdate.ts';

it.for([
  {
    case: 'never updated',
    createdAt: '2026-12-03T09:15:00.123456Z',
    updatedAt: '2026-12-03T09:15:00.123456Z',
    expected: false,
  },
  {
    case: 'the same moment written with another precision',
    createdAt: '2026-12-03T09:15:00.120000Z',
    updatedAt: '2026-12-03T09:15:00.12Z',
    expected: false,
  },
  {
    case: 'updated within the same second, where the strings sort backwards',
    createdAt: '2026-12-03T09:15:00Z',
    updatedAt: '2026-12-03T09:15:00.250Z',
    expected: true,
  },
  {
    case: 'updated days later',
    createdAt: '2026-12-03T09:15:00.123456Z',
    updatedAt: '2026-12-10T08:05:00.654321Z',
    expected: true,
  },
])('tells whether a Note was updated: $case', (example) => {
  expect(isNoteUpdated(example)).toBe(example.expected);
});
