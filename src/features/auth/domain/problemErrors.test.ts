import { describe, expect, it } from 'vitest';

import { mapProblemToFormErrors } from './problemErrors.ts';

const REGISTER_FIELDS = ['email', 'password'] as const;

describe('mapProblemToFormErrors', () => {
  it('puts each backend message on the field it names', () => {
    const formErrors = mapProblemToFormErrors({
      problem: {
        title: 'Validation failed',
        status: 400,
        detail: 'Request validation failed',
        errors: [
          { field: 'email', message: 'must be a well-formed email address' },
          {
            field: 'password',
            message: 'length must be between 8 and 128 characters',
          },
        ],
      },
      fields: REGISTER_FIELDS,
    });

    expect(formErrors).toEqual({
      fieldErrors: [
        { field: 'email', message: 'must be a well-formed email address' },
        {
          field: 'password',
          message: 'length must be between 8 and 128 characters',
        },
      ],
      formError: undefined,
    });
  });

  it('lists field errors in the order of the form’s fields, so the first is the first invalid field', () => {
    const formErrors = mapProblemToFormErrors({
      problem: {
        title: 'Validation failed',
        status: 400,
        detail: 'Request validation failed',
        errors: [
          {
            field: 'password',
            message: 'length must be between 8 and 128 characters',
          },
          { field: 'email', message: 'must be a well-formed email address' },
        ],
      },
      fields: REGISTER_FIELDS,
    });

    expect(formErrors.fieldErrors).toEqual([
      { field: 'email', message: 'must be a well-formed email address' },
      {
        field: 'password',
        message: 'length must be between 8 and 128 characters',
      },
    ]);
  });

  it('shows only the first message for a field that fails two rules', () => {
    const formErrors = mapProblemToFormErrors({
      problem: {
        title: 'Validation failed',
        status: 400,
        detail: 'Request validation failed',
        errors: [
          { field: 'password', message: 'must not be blank' },
          {
            field: 'password',
            message: 'length must be between 8 and 128 characters',
          },
        ],
      },
      fields: REGISTER_FIELDS,
    });

    expect(formErrors.fieldErrors).toEqual([
      { field: 'password', message: 'must not be blank' },
    ]);
  });

  it('shows an error for a field the form lacks as a form-level message', () => {
    const formErrors = mapProblemToFormErrors({
      problem: {
        title: 'Validation failed',
        status: 400,
        detail: 'Request validation failed',
        errors: [
          {
            field: 'password',
            message: 'length must be between 8 and 128 characters',
          },
          { field: 'displayName', message: 'must not be blank' },
        ],
      },
      fields: REGISTER_FIELDS,
    });

    expect(formErrors).toEqual({
      fieldErrors: [
        {
          field: 'password',
          message: 'length must be between 8 and 128 characters',
        },
      ],
      formError: 'displayName must not be blank',
    });
  });

  it('keeps every error for fields the form lacks in the form-level message', () => {
    const formErrors = mapProblemToFormErrors({
      problem: {
        title: 'Validation failed',
        status: 400,
        detail: 'Request validation failed',
        errors: [
          { field: 'displayName', message: 'must not be blank' },
          { field: 'locale', message: 'must not be null' },
        ],
      },
      fields: REGISTER_FIELDS,
    });

    expect(formErrors.formError).toBe(
      'displayName must not be blank; locale must not be null',
    );
  });

  it('shows the detail of a 400 without errors as a form-level message', () => {
    const formErrors = mapProblemToFormErrors({
      problem: {
        title: 'Bad Request',
        status: 400,
        detail: 'Failed to read request',
      },
      fields: REGISTER_FIELDS,
    });

    expect(formErrors).toEqual({
      fieldErrors: [],
      formError: 'Failed to read request',
    });
  });
});
