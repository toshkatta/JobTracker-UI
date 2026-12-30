import { http } from './http.ts';
import {
  CURRENT_USER,
  problemHeaders,
  USER_EMAIL,
  USER_PASSWORD,
} from './logIn.ts';
import type { renderRoute } from './renderRoute.tsx';

export const acceptsRegister = http.post('/api/auth/register', ({ response }) =>
  response(201).json(CURRENT_USER),
);

export const refusesTakenEmail = http.post(
  '/api/auth/register',
  ({ response }) =>
    response(409).json(
      {
        title: 'Email already registered',
        status: 409,
        detail: `Email ${USER_EMAIL} is already registered`,
      },
      { headers: problemHeaders },
    ),
);

type Screen = Awaited<ReturnType<typeof renderRoute>>;

// An empty value leaves its field empty.
export async function fillInRegisterForm({
  screen,
  email = USER_EMAIL,
  password = USER_PASSWORD,
  passwordConfirmation = password,
}: {
  screen: Screen;
  email?: string;
  password?: string;
  passwordConfirmation?: string;
}) {
  if (email !== '') {
    await screen.getByRole('textbox', { name: 'Email' }).fill(email);
  }
  if (password !== '') {
    await screen.getByLabelText('Password', { exact: true }).fill(password);
  }
  if (passwordConfirmation !== '') {
    await screen
      .getByLabelText('Confirm password', { exact: true })
      .fill(passwordConfirmation);
  }
}

// The screen must show the register page.
export async function registerThroughForm({ screen }: { screen: Screen }) {
  await fillInRegisterForm({ screen });
  await screen.getByRole('button', { name: 'Create account' }).click();
}
