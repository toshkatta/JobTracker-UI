import { expect, it } from 'vitest';

import { NO_BREAK_SPACE } from '@/shared/text/characters.ts';

import {
  ANY_SALARY,
  describeSalaryRange,
  salaryRangeSchema,
  toSalaryRangeFormValues,
} from './salaryFilter.ts';

const SIXTY = `€60${NO_BREAK_SPACE}000`;
const EIGHTY = `€80${NO_BREAK_SPACE}000`;

function errorsOf(typed: { min: string; max: string }) {
  const { error } = salaryRangeSchema.safeParse(typed);
  return Object.fromEntries(
    error?.issues.map(({ path, message }) => [path.join('.'), message]) ?? [],
  );
}

it.each([
  { range: { min: 60_000, max: 80_000 }, text: `${SIXTY} – ${EIGHTY}` },
  { range: { min: 60_000, max: null }, text: `at least ${SIXTY}` },
  { range: { min: null, max: 80_000 }, text: `at most ${EIGHTY}` },
  { range: { min: 0, max: null }, text: 'at least €0' },
  { range: { min: null, max: 0 }, text: 'at most €0' },
  { range: { min: 0, max: 5000 }, text: '€0 – €5000' },
])('describes $range as "$text"', ({ range, text }) => {
  expect(describeSalaryRange(range)).toBe(text);
});

it('describes no range as nothing', () => {
  expect(describeSalaryRange(ANY_SALARY)).toBeUndefined();
});

it.each([
  { typed: { min: '', max: '' }, range: ANY_SALARY },
  { typed: { min: '0', max: '' }, range: { min: 0, max: null } },
  { typed: { min: '', max: ' 80000 ' }, range: { min: null, max: 80_000 } },
  {
    typed: { min: '60000', max: '60000' },
    range: { min: 60_000, max: 60_000 },
  },
  // Compared as numbers: as text, "9000" comes after "10000".
  { typed: { min: '9000', max: '10000' }, range: { min: 9000, max: 10_000 } },
  {
    typed: { min: '€60 000', max: '80.000' },
    range: { min: 60_000, max: 80_000 },
  },
  {
    typed: { min: '', max: '2147483647' },
    range: { min: null, max: 2_147_483_647 },
  },
])('reads $typed as $range', ({ typed, range }) => {
  expect(salaryRangeSchema.parse(typed)).toEqual(range);
});

it('refuses a minimum above the maximum, under the maximum', () => {
  expect(errorsOf({ min: '60001', max: '60000' })).toEqual({
    max: 'Must be at least the minimum.',
  });
});

it.each(['2147483648', '60000.5'])(
  'refuses only a minimum of "%s", not also the maximum below it',
  (min) => {
    expect(Object.keys(errorsOf({ min, max: '3' }))).toEqual(['min']);
  },
);

it.each(['min', 'max'] as const)(
  "refuses in %s what the form's salary field refuses",
  (end) => {
    const empty = { min: '', max: '' };

    expect(errorsOf({ ...empty, [end]: '-1' })).toEqual({
      [end]: 'Enter a whole number of euros, or leave it empty.',
    });
    expect(errorsOf({ ...empty, [end]: '2147483648' })).toEqual({
      [end]: `Enter at most 2${NO_BREAK_SPACE}147${NO_BREAK_SPACE}483${NO_BREAK_SPACE}647.`,
    });
  },
);

it('fills the fields with a range, an open end left empty', () => {
  expect(toSalaryRangeFormValues({ min: 0, max: null })).toEqual({
    min: '0',
    max: '',
  });
});
