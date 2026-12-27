import { z } from 'zod';

// The API's own limit.
export const SALARY_MAX = 2_147_483_647;

// A fixed locale, never the browser's, so every screen groups digits alike.
// Bulgarian groups with a no-break space, and leaves four digits ungrouped.
const salaryFormat = new Intl.NumberFormat('bg-BG', {
  maximumFractionDigits: 0,
});

// `undefined` when none is set, which is not the same as 0.
export function formatSalary(salary: number | null): string | undefined {
  return salary === null ? undefined : salaryFormat.format(salary);
}

// A salary field's text, read as the API takes it: null when left empty.
// Each `abort` keeps a range from also comparing its ends: one mistake, one error.
export const salaryTextSchema = z
  .string()
  .trim()
  .regex(/^\d*$/u, {
    error: 'Enter a whole number of euros, or leave it empty.',
    abort: true,
  })
  .transform((salary) => (salary === '' ? null : Number(salary)))
  .refine((salary) => salary === null || salary <= SALARY_MAX, {
    error: `Enter at most ${formatSalary(SALARY_MAX)}.`,
    abort: true,
  });

export function toSalaryText(salary: number | null): string {
  return salary === null ? '' : String(salary);
}
