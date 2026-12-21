import { z } from 'zod';

import type { components } from '@/shared/api/schema.d.ts';
import { parseInstant } from '@/shared/time/instants.ts';

import {
  STATUSES,
  type JobApplication,
  type Status,
} from './jobApplication.ts';
import { formatSalary } from './salary.ts';

// The API's own limits. It counts text in Unicode code points, so an emoji
// counts as one character, where JavaScript's `length` counts two.
const TEXT_MAX_LENGTH = 100;
const SALARY_MAX = 2_147_483_647;

// The fields the API names in its field errors, in the form's order.
export const JOB_APPLICATION_FIELDS = [
  'company',
  'position',
  'status',
  'appliedOn',
  'salary',
] as const satisfies readonly (keyof JobApplicationFormValues)[];

// As the fields hold them: Applied On is null while empty or unreadable, and
// the salary is the text typed.
export type JobApplicationFormValues = {
  company: string;
  position: string;
  status: Status;
  appliedOn: Date | null;
  salary: string;
};

export type JobApplicationRequest =
  components['schemas']['JobApplicationRequest'];

// The API refuses a malformed date, salary or Status without naming a field,
// so all it would refuse is caught here. `now` is the moment of submitting.
export function createJobApplicationFormSchema({ now }: { now: Date }) {
  return z.object({
    company: requiredText('Enter the company.'),
    position: requiredText('Enter the position.'),
    status: z.enum(STATUSES),
    appliedOn: z
      .date()
      .nullable()
      .pipe(
        z
          .date({ error: 'Enter when you applied, like 2 Dec 2026, 09:30.' })
          .max(now, { error: "Can't be later than now." })
          .transform((appliedOn) => appliedOn.toISOString()),
      ),
    salary: z
      .string()
      .trim()
      .regex(/^\d*$/u, {
        error: 'Enter a whole number of euros, or leave it empty.',
      })
      .transform((salary) => (salary === '' ? null : Number(salary)))
      .refine((salary) => salary === null || salary <= SALARY_MAX, {
        error: `Enter at most ${formatSalary(SALARY_MAX)}.`,
      }),
  }) satisfies z.ZodType<JobApplicationRequest, JobApplicationFormValues>;
}

export function toJobApplicationFormValues({
  company,
  position,
  status,
  appliedOn,
  salary,
}: JobApplication): JobApplicationFormValues {
  return {
    company,
    position,
    status,
    appliedOn: parseInstant(appliedOn),
    salary: salary === null ? '' : String(salary),
  };
}

// A Date holds milliseconds and the API microseconds, so an Applied On the
// User left alone goes back as the API sent it, not as the form rounded it.
export function keepSavedAppliedOn({
  request,
  saved,
}: {
  request: JobApplicationRequest;
  saved: JobApplication;
}): JobApplicationRequest {
  const isSameMoment =
    parseInstant(request.appliedOn).getTime() ===
    parseInstant(saved.appliedOn).getTime();
  return isSameMoment ? { ...request, appliedOn: saved.appliedOn } : request;
}

function requiredText(emptyMessage: string) {
  return z
    .string()
    .trim()
    .min(1, { error: emptyMessage })
    .refine((text) => [...text].length <= TEXT_MAX_LENGTH, {
      error: `Use at most ${TEXT_MAX_LENGTH} characters.`,
    });
}
