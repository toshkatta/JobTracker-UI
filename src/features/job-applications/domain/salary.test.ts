import { expect, it } from 'vitest';

import {
  NARROW_NO_BREAK_SPACE,
  NO_BREAK_SPACE,
} from '@/shared/text/characters.ts';

import { formatSalary, SALARY_MAX, salaryTextSchema } from './salary.ts';

function errorsOf(text: string) {
  return salaryTextSchema
    .safeParse(text)
    .error?.issues.map(({ message }) => message);
}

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

it.each([0, 999, 5000, 55_000, 1_250_000, SALARY_MAX])(
  'reads a salary of %i back from the text that shows it, with and without its €',
  (salary) => {
    const shown = formatSalary(salary);

    expect(salaryTextSchema.parse(shown)).toBe(salary);
    expect(salaryTextSchema.parse(`€${shown}`)).toBe(salary);
  },
);

it.each([
  { text: '0', salary: 0 },
  { text: '55000', salary: 55_000 },
  { text: '55 000', salary: 55_000 },
  { text: `55${NO_BREAK_SPACE}000`, salary: 55_000 },
  { text: `55${NARROW_NO_BREAK_SPACE}000`, salary: 55_000 },
  { text: `1 250${NO_BREAK_SPACE}000`, salary: 1_250_000 },
  { text: ' 55000 ', salary: 55_000 },
  { text: '55.000', salary: 55_000 },
  { text: '55,000', salary: 55_000 },
  { text: '5.000', salary: 5000 },
  { text: '550,000', salary: 550_000 },
  { text: '1.250.000', salary: 1_250_000 },
  { text: '1,250,000', salary: 1_250_000 },
  { text: '€55000', salary: 55_000 },
  { text: '55000€', salary: 55_000 },
  { text: '€ 55 000', salary: 55_000 },
  { text: '55.000 €', salary: 55_000 },
  { text: `55,000${NO_BREAK_SPACE}€`, salary: 55_000 },
  { text: String(SALARY_MAX), salary: SALARY_MAX },
  { text: '2,147,483,647', salary: SALARY_MAX },
])('reads "$text" as $salary', ({ text, salary }) => {
  expect(salaryTextSchema.parse(text)).toBe(salary);
});

it.each(['', '   ', NO_BREAK_SPACE])('reads "%s" as no salary', (text) => {
  expect(salaryTextSchema.parse(text)).toBeNull();
});

it.each([
  '1 250.000',
  '1.250 000',
  '1.250,000',
  '55. 000',
  '55.5',
  '1.5',
  '55000.00',
  '55000.000',
  '1250,000',
  '1,25,000',
  '55,0000',
  '55.',
  '.500',
  '55k',
  '1e3',
  'abc',
  '-5',
  '€-5',
  '€',
  ' € ',
  '€€55000',
  '€55000€',
  '55€000',
])('refuses "%s"', (text) => {
  expect(errorsOf(text)).toEqual([
    'Enter a whole number of euros, or leave it empty.',
  ]);
});

it.each(['2147483648', '2 147 483 648', '€2.147.483.648'])(
  'refuses "%s", one past the largest the API stores',
  (text) => {
    expect(errorsOf(text)).toEqual([
      `Enter at most 2${NO_BREAK_SPACE}147${NO_BREAK_SPACE}483${NO_BREAK_SPACE}647.`,
    ]);
  },
);
