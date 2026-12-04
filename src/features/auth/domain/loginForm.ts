import { z } from 'zod';

// Login checks only that both fields are filled and the email looks like one;
// the length rules belong to registering.
export const loginFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { error: 'Enter your email.' })
    .pipe(z.email({ error: 'Enter a valid email address.' })),
  password: z.string().min(1, { error: 'Enter your password.' }),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
