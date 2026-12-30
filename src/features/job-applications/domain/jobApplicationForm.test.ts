import { expect, it } from 'vitest';

import { NO_BREAK_SPACE } from '@/shared/text/characters.ts';

import type { JobApplication } from './jobApplication.ts';
import {
  createJobApplicationFormSchema,
  keepSavedAppliedOn,
  toJobApplicationFormValues,
  type JobApplicationFormValues,
} from './jobApplicationForm.ts';

const NOW = new Date(2026, 11, 10, 9, 30, 45);
const ONE_MINUTE = 60_000;
const EMOJI = '🚀';

const APPLIED_ON = new Date(2026, 11, 10, 9, 30);

const VALID: JobApplicationFormValues = {
  company: 'Acme',
  position: 'Backend Developer',
  status: 'APPLIED',
  appliedOn: APPLIED_ON,
  salary: '',
};

// Applied On with microseconds, as the API can send it.
const SAVED: JobApplication = {
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a01',
  company: 'Acme',
  position: 'Backend Developer',
  status: 'REJECTED',
  salary: 55_000,
  appliedOn: '2026-12-02T12:00:00.123456Z',
  createdAt: '2026-12-02T12:05:00Z',
  updatedAt: '2026-12-09T12:30:00Z',
  hasImportantNote: false,
};

function validate(changes: Partial<JobApplicationFormValues>) {
  return createJobApplicationFormSchema({ now: NOW }).safeParse({
    ...VALID,
    ...changes,
  });
}

// The message on each field that failed, or the request body when none did.
function errorsOf(changes: Partial<JobApplicationFormValues>) {
  const result = validate(changes);
  return result.success
    ? {}
    : Object.fromEntries(
        result.error.issues.map((issue) => [
          issue.path.join('.'),
          issue.message,
        ]),
      );
}

it('turns valid values into the request body, sending Applied On as a UTC instant', () => {
  const result = validate({ salary: '55000' });

  expect(result.data).toEqual({
    company: 'Acme',
    position: 'Backend Developer',
    status: 'APPLIED',
    appliedOn: APPLIED_ON.toISOString(),
    salary: 55_000,
  });
});

it('sends an empty salary as null', () => {
  expect(validate({ salary: '' }).data?.salary).toBeNull();
});

it.for(['company', 'position'] as const)(
  'accepts a %s of 100 characters and refuses 101',
  (field) => {
    expect(errorsOf({ [field]: 'a'.repeat(100) })).toEqual({});
    expect(errorsOf({ [field]: 'a'.repeat(101) })).toEqual({
      [field]: 'Use at most 100 characters.',
    });
  },
);

it.for(['company', 'position'] as const)(
  'counts an emoji in the %s as one character, as the API does',
  (field) => {
    expect(errorsOf({ [field]: EMOJI.repeat(100) })).toEqual({});
    expect(errorsOf({ [field]: EMOJI.repeat(101) })).toEqual({
      [field]: 'Use at most 100 characters.',
    });
  },
);

it.for([
  { field: 'company', message: 'Enter the company.' },
  { field: 'position', message: 'Enter the position.' },
] as const)(
  'refuses an empty or whitespace-only $field',
  ({ field, message }) => {
    expect(errorsOf({ [field]: '' })).toEqual({ [field]: message });
    expect(errorsOf({ [field]: '  \t ' })).toEqual({ [field]: message });
  },
);

it('sends the company and position without the spaces around them', () => {
  const result = validate({
    company: '  Acme ',
    position: ' Backend Developer  ',
  });

  expect(result.data).toMatchObject({
    company: 'Acme',
    position: 'Backend Developer',
  });
});

it.for([
  { salary: '0', sent: 0 },
  { salary: '2147483647', sent: 2_147_483_647 },
  { salary: ' 5000 ', sent: 5000 },
  { salary: '5,000', sent: 5000 },
])('accepts a salary of "$salary"', ({ salary, sent }) => {
  expect(validate({ salary }).data?.salary).toBe(sent);
});

it.for(['-1', '1.5', '1e3', 'abc'])('refuses a salary of "%s"', (salary) => {
  expect(errorsOf({ salary })).toEqual({
    salary: 'Enter a whole number of euros, or leave it empty.',
  });
});

it('refuses a salary of 2,147,483,648, one past the largest the API stores', () => {
  expect(errorsOf({ salary: '2147483648' })).toEqual({
    salary: `Enter at most 2${NO_BREAK_SPACE}147${NO_BREAK_SPACE}483${NO_BREAK_SPACE}647.`,
  });
});

it('accepts an Applied On of now', () => {
  expect(errorsOf({ appliedOn: NOW })).toEqual({});
});

it('refuses an Applied On one minute later than now', () => {
  expect(errorsOf({ appliedOn: new Date(NOW.getTime() + ONE_MINUTE) })).toEqual(
    { appliedOn: "Can't be later than now." },
  );
});

it.for([null, 'yesterday'])(
  'refuses an Applied On of %j, which is empty or no date',
  (appliedOn) => {
    expect(errorsOf({ appliedOn })).toEqual({
      appliedOn: 'Enter when you applied, like 2 Dec 2026, 09:30.',
    });
  },
);

it('fills the form from a saved Job Application, its salary as text', () => {
  expect(toJobApplicationFormValues(SAVED)).toEqual({
    company: 'Acme',
    position: 'Backend Developer',
    status: 'REJECTED',
    appliedOn: new Date('2026-12-02T12:00:00.123Z'),
    salary: '55000',
  });
});

it('fills an unset salary as an empty field', () => {
  expect(toJobApplicationFormValues({ ...SAVED, salary: null }).salary).toBe(
    '',
  );
});

it('sends back the saved Applied On exactly as the API sent it when it is the same moment', () => {
  const request = {
    company: 'Acme',
    position: 'Backend Developer',
    status: 'APPLIED',
    appliedOn: '2026-12-02T12:00:00.123Z',
    salary: null,
  } as const;

  expect(keepSavedAppliedOn({ request, saved: SAVED })).toEqual({
    ...request,
    appliedOn: '2026-12-02T12:00:00.123456Z',
  });
});

it('sends a changed Applied On as the form gives it', () => {
  const request = {
    company: 'Acme',
    position: 'Backend Developer',
    status: 'REJECTED',
    appliedOn: '2026-12-02T12:15:00.000Z',
    salary: 55_000,
  } as const;

  expect(keepSavedAppliedOn({ request, saved: SAVED })).toEqual(request);
});
