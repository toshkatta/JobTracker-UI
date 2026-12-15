import { expect, it } from 'vitest';

import { NO_BREAK_SPACE } from '@/shared/text/characters.ts';

import { formatSalary } from './salary.ts';

it.each([
  { salary: 0, shown: '0' },
  { salary: 999, shown: '999' },
  { salary: 5000, shown: '5000' },
  { salary: 55_000, shown: `55${NO_BREAK_SPACE}000` },
  {
    salary: 2_147_483_647,
    shown: `2${NO_BREAK_SPACE}147${NO_BREAK_SPACE}483${NO_BREAK_SPACE}647`,
  },
])('shows a salary of $salary as "$shown"', ({ salary, shown }) => {
  expect(formatSalary(salary)).toBe(shown);
});

it('shows nothing for a salary that is not set, so it never reads as 0', () => {
  expect(formatSalary(null)).toBeUndefined();
});
