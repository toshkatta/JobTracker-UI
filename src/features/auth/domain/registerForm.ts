import { z } from 'zod';

// The backend's own limits; 72 is as much of a password as bcrypt reads.
const EMAIL_MAX_LENGTH = 255;
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 72;

export const REGISTER_FIELDS = ['email', 'password'] as const;

export const registerFormSchema = z
  .object({
    email: z
      .string()
      .trim()
      .min(1, { error: 'Enter your email.' })
      .max(EMAIL_MAX_LENGTH, {
        error: `Use an email address of at most ${EMAIL_MAX_LENGTH} characters.`,
      })
      .pipe(z.email({ error: 'Enter a valid email address.' })),
    password: z
      .string()
      .min(1, { error: 'Enter a password.' })
      .min(PASSWORD_MIN_LENGTH, {
        error: `Use at least ${PASSWORD_MIN_LENGTH} characters.`,
      })
      .max(PASSWORD_MAX_LENGTH, {
        error: `Use at most ${PASSWORD_MAX_LENGTH} characters.`,
      }),
    passwordConfirmation: z
      .string()
      .min(1, { error: 'Enter your password again.' }),
  })
  .refine(
    ({ password, passwordConfirmation }) => password === passwordConfirmation,
    { path: ['passwordConfirmation'], error: "The passwords don't match." },
  );

export type RegisterFormValues = z.infer<typeof registerFormSchema>;

export const PASSWORD_HINT = `At least ${PASSWORD_MIN_LENGTH} characters.`;
