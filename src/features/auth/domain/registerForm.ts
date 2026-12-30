import { z } from 'zod';

// The backend's own limits. It counts a password in Unicode code points
// after NFC normalization, so an emoji or an é counts as one character.
const EMAIL_MAX_LENGTH = 255;
export const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;

export const PASSWORD_TOO_SHORT = `Use at least ${PASSWORD_MIN_LENGTH} characters.`;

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
      .refine((password) => countCharacters(password) >= PASSWORD_MIN_LENGTH, {
        error: PASSWORD_TOO_SHORT,
      })
      .refine((password) => countCharacters(password) <= PASSWORD_MAX_LENGTH, {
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

function countCharacters(password: string) {
  return [...password.normalize('NFC')].length;
}
