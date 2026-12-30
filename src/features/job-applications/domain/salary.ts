import { z } from 'zod';

// The API's own limit.
export const SALARY_MAX = 2_147_483_647;

// A fixed locale, never the browser's, so every screen groups digits alike.
// Bulgarian groups with a no-break space, and leaves four digits ungrouped.
const salaryFormat = new Intl.NumberFormat('bg-BG', {
  maximumFractionDigits: 0,
});

// `\s` covers no-break spaces too.
const SPACED_DIGITS = /^\d[\d\s]*$/u;

// Groups of three after one kind of mark, so 55.5 isn't read as 555.
const GROUPED_DIGITS = /^\d{1,3}([.,])\d{3}(?:\1\d{3})*$/u;

// `undefined` when none is set, which is not the same as 0.
export function formatSalary(salary: number | null): string | undefined {
  return salary === null ? undefined : salaryFormat.format(salary);
}

// A salary field's text, read as the API takes it: null when left empty.
// Each `abort` keeps a range from also comparing its ends: one mistake, one error.
export const salaryTextSchema = z
  .string()
  .trim()
  .refine((text) => text === '' || isWholeAmount(text), {
    error: 'Enter a whole number of euros, or leave it empty.',
    abort: true,
  })
  .transform((text) => (text === '' ? null : Number(text.replace(/\D/gu, ''))))
  .refine((salary) => salary === null || salary <= SALARY_MAX, {
    error: `Enter at most ${formatSalary(SALARY_MAX)}.`,
    abort: true,
  });

function isWholeAmount(text: string) {
  const amount = removeEuroSign(text);
  return SPACED_DIGITS.test(amount) || GROUPED_DIGITS.test(amount);
}

// Removes one € only, so a second is refused.
function removeEuroSign(text: string) {
  return text.replace(/^€|€$/u, '').trim();
}

export function toSalaryText(salary: number | null): string {
  return salary === null ? '' : String(salary);
}
