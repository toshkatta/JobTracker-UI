import { expect, it } from 'vitest';

import { answersJobApplications, pageOf } from '@/test/jobApplications.ts';
import {
  acceptsLogin,
  answersCurrentUser,
  answersRefresh,
  logInThroughForm,
  refusesRefresh,
} from '@/test/logIn.ts';
import { renderRoute } from '@/test/renderRoute.tsx';

const UNKNOWN_URL = '/no-such-page';

const PAGE_MISSING_MESSAGE = "That page doesn't exist.";

const answersEmptyList = answersJobApplications(pageOf({ content: [] }));

it('sends the User home with a message when the URL matches no page', async () => {
  const screen = await renderRoute({
    url: UNKNOWN_URL,
    handlers: [answersRefresh, answersCurrentUser, answersEmptyList],
  });

  await expect
    .element(screen.getByText(PAGE_MISSING_MESSAGE, { exact: true }))
    .toBeVisible();
  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Job applications' }),
    )
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});

it('sends a logged-out visitor to log in first, and shows the message once they arrive home', async () => {
  const screen = await renderRoute({
    url: UNKNOWN_URL,
    handlers: [
      refusesRefresh,
      acceptsLogin,
      answersCurrentUser,
      answersEmptyList,
    ],
  });
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  expect(
    screen.getByText(PAGE_MISSING_MESSAGE, { exact: true }).all(),
  ).toHaveLength(0);

  await logInThroughForm({ screen });

  await expect
    .element(screen.getByText(PAGE_MISSING_MESSAGE, { exact: true }))
    .toBeVisible();
  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Job applications' }),
    )
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});
