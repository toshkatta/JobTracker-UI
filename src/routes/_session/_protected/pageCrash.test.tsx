import { beforeEach, expect, it, vi } from 'vitest';

import { http } from '@/test/http.ts';
import { ACME } from '@/test/jobApplications.ts';
import {
  acceptsLogout,
  answersCurrentUser,
  answersRefresh,
  USER_EMAIL,
} from '@/test/logIn.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { showHeaderControls } from '@/test/viewport.ts';

beforeEach(showHeaderControls);

// Only a bug crashes a page inside the layout, and no API answer can cause
// one, so this file makes home and detail throw (CODING_STANDARDS.md, "Tests").
vi.mock('@/features/job-applications/index.ts', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('@/features/job-applications/index.ts')
  >()),
  JobApplicationListPage: () => {
    throw new Error('Home broke');
  },
  JobApplicationDetailPage: () => {
    throw new Error('Detail broke');
  },
}));

it('shows the error screen in place of a page that crashes, under the header', async () => {
  const screen = await renderRoute({
    url: '/',
    handlers: [answersRefresh, answersCurrentUser],
  });
  const banner = screen.getByRole('banner');

  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Something went wrong' }),
    )
    .toBeVisible();
  await expect
    .element(banner.getByText(`Signed in as ${USER_EMAIL}`))
    .toBeVisible();
  await expect
    .element(banner.getByRole('button', { name: /^Switch to .* theme$/ }))
    .toBeVisible();
  await expect
    .element(banner.getByRole('button', { name: 'Log out' }))
    .toBeVisible();
  // Tests run as a development build, which shows the error as a hint.
  await expect
    .element(screen.getByText('Home broke', { exact: true }))
    .toBeVisible();
  // The screen has no theme toggle of its own.
  expect(
    screen.getByRole('button', { name: /^Switch to .* theme$/ }).all(),
  ).toHaveLength(1);
});

it('logs the User out from the header while a page shows the error screen', async () => {
  const screen = await renderRoute({
    url: '/',
    handlers: [answersRefresh, answersCurrentUser, acceptsLogout],
  });
  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Something went wrong' }),
    )
    .toBeVisible();

  await screen.getByRole('button', { name: 'Log out' }).click();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  expect(screen.router.state.location.pathname).toBe('/login');
});

it('offers a way home from a page that crashes away from home', async () => {
  const screen = await renderRoute({
    url: `/job-applications/${ACME.id}`,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      http.get('/api/job-applications/{id}', ({ response }) =>
        response(200).json(ACME),
      ),
    ],
  });
  await expect
    .element(screen.getByText('Detail broke', { exact: true }))
    .toBeVisible();
  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Something went wrong' }),
    )
    .toBeVisible();
  await expect
    .element(
      screen.getByRole('banner').getByRole('button', { name: 'Log out' }),
    )
    .toBeVisible();

  await screen.getByRole('link', { name: 'Go to the home page' }).click();

  await expect
    .element(screen.getByText('Home broke', { exact: true }))
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});
