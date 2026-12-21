import type { components } from '@/shared/api/schema.d.ts';

export type Problem = components['schemas']['Problem'];
type FieldError = components['schemas']['ProblemFieldError'];

export type FormErrors<Field extends string> = {
  fieldErrors: { field: Field; message: string }[];
  formError: string | undefined;
};

// Backend messages are shown as-is: they carry no rule code to translate.
export function mapProblemToFormErrors<Field extends string>({
  problem,
  fields,
}: {
  problem: Problem;
  fields: readonly Field[];
}): FormErrors<Field> {
  const errors = firstErrorPerField(problem.errors ?? []);
  return {
    // In the form's order, so the first is the field to focus.
    fieldErrors: fields.flatMap((field) => {
      const error = errors.find((fieldError) => fieldError.field === field);
      return error === undefined ? [] : [{ field, message: error.message }];
    }),
    formError: describeFormError({
      detail: problem.detail,
      unknownFieldErrors: errors.filter(
        (error) => !fields.some((field) => field === error.field),
      ),
      hasFieldErrors: errors.length > 0,
    }),
  };
}

// A field can fail two rules at once, such as a blank password.
function firstErrorPerField(errors: FieldError[]) {
  return errors.filter(
    (error, index) =>
      errors.findIndex(({ field }) => field === error.field) === index,
  );
}

// A 400 with no field errors, such as malformed JSON, says what went wrong only
// in its detail.
function describeFormError({
  detail,
  unknownFieldErrors,
  hasFieldErrors,
}: {
  detail: string;
  unknownFieldErrors: FieldError[];
  hasFieldErrors: boolean;
}) {
  if (!hasFieldErrors) {
    return detail;
  }
  return unknownFieldErrors.length === 0
    ? undefined
    : unknownFieldErrors
        .map(({ field, message }) => `${field} ${message}`)
        .join('; ');
}
