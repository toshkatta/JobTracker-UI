import { expect, it } from 'vitest';

import { NO_BREAK_SPACE } from '@/shared/text/characters.ts';

import {
  createJobApplicationFormSchema,
  type JobApplicationFormValues,
} from './jobApplicationForm.ts';

const NOW = new Date(2026, 11, 10, 9, 30, 45);
const ONE_MINUTE = 60_000;
const EMOJI = '🚀';

const VALID: JobApplicationFormValues = {
  company: 'Acme',
  position: 'Backend Developer',
  status: 'APPLIED',
  appliedOn: new Date(2026, 11, 10, 9, 30),
  salary: '',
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
    appliedOn: VALID.appliedOn?.toISOString(),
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
])('accepts a salary of "$salary"', ({ salary, sent }) => {
  expect(validate({ salary }).data?.salary).toBe(sent);
});

it.for(['-1', '1.5', '5,000', '1e3', 'abc'])(
  'refuses a salary of "%s"',
  (salary) => {
    expect(errorsOf({ salary })).toEqual({
      salary: 'Enter a whole number of euros, or leave it empty.',
    });
  },
);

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

it('refuses an Applied On that is empty or could not be read', () => {
  expect(errorsOf({ appliedOn: null })).toEqual({
    appliedOn: 'Enter when you applied, like 2 Dec 2026, 09:30.',
  });
});
