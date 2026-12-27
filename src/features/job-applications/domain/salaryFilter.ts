import { z } from 'zod';

import { formatSalary, salaryTextSchema, toSalaryText } from './salary.ts';

// Whole euros, both ends included. An end left out is null, and so open.
export type SalaryRange = { min: number | null; max: number | null };

export const ANY_SALARY = { min: null, max: null } satisfies SalaryRange;

export function isSalaryRangeSet({ min, max }: SalaryRange): boolean {
  return min !== null || max !== null;
}

// The URL and the API name the ends alike.
export type SalaryParams = { salaryMin?: number; salaryMax?: number };

export function toSalaryRange({
  salaryMin,
  salaryMax,
}: SalaryParams): SalaryRange {
  const range = { min: salaryMin ?? null, max: salaryMax ?? null };
  return isReversed(range) ? ANY_SALARY : range;
}

function isReversed({ min, max }: SalaryRange) {
  return min !== null && max !== null && min > max;
}

export function toSalaryParams({ min, max }: SalaryRange): SalaryParams {
  return { salaryMin: min ?? undefined, salaryMax: max ?? undefined };
}

export const salaryRangeSchema = z
  .object({ min: salaryTextSchema, max: salaryTextSchema })
  .refine((range) => !isReversed(range), {
    path: ['max'],
    error: 'Must be at least the minimum.',
  });

// Each end as typed, before it is read as a number.
export type SalaryRangeFormValues = z.input<typeof salaryRangeSchema>;

export function toSalaryRangeFormValues({
  min,
  max,
}: SalaryRange): SalaryRangeFormValues {
  return { min: toSalaryText(min), max: toSalaryText(max) };
}

export function describeSalaryRange({
  min,
  max,
}: SalaryRange): string | undefined {
  const minimum = formatSalary(min);
  const maximum = formatSalary(max);
  if (minimum !== undefined && maximum !== undefined) {
    return `€${minimum} – €${maximum}`;
  }
  if (minimum !== undefined) {
    return `at least €${minimum}`;
  }
  return maximum === undefined ? undefined : `at most €${maximum}`;
}
