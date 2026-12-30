import { beforeEach, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import {
  acceptsLogin,
  acceptsLogout,
  ACCESS_TOKEN,
  answersCurrentUser,
  answersRefresh,
  CURRENT_USER,
  refusesLaterRefreshes,
  USER_EMAIL,
  USER_PASSWORD,
} from '@/test/logIn.ts';
import { SAME_USER_LOGIN_TOKEN } from '@/test/otherUser.ts';
import { playPageReload } from '@/test/pageReload.ts';
import { refusesTakenEmail, registerThroughForm } from '@/test/register.ts';
import { renderAgain, renderRoute } from '@/test/renderRoute.tsx';
import { answerUser, openTabWithHeldChecks } from '@/test/userChecks.ts';
import { showHeaderControls } from '@/test/viewport.ts';

beforeEach(showHeaderControls);

type Screen = Awaited<ReturnType<typeof renderRoute>>;

const RETURN_PATH = '/?status=interview';
const RETURN_PATH_SEARCH = `returnPath=${encodeURIComponent(RETURN_PATH)}`;

function getEmailField(screen: Screen) {
  return screen.getByRole('textbox', { name: 'Email' });
}

function getPasswordField(screen: Screen) {
  return screen.getByLabelText('Password', { exact: true });
}

async function expectPage({ screen, name }: { screen: Screen; name: string }) {
  await expect
    .element(screen.getByRole('heading', { level: 1, name }))
    .toBeVisible();
}

// Returns the path and state of the entry it goes to. The state is the event's,
// because the app may clear the entry's own right after.
async function goInHistory({ screen, by }: { screen: Screen; by: number }) {
  const entry = new Promise<{ pathname: string; state: unknown }>((resolve) => {
    window.addEventListener(
      'popstate',
      ({ state }) => {
        resolve({ pathname: window.location.pathname, state });
      },
      { capture: true, once: true },
    );
  });
  screen.router.history.go(by);
  return entry;
}

async function expectNoEmailOnReturn({
  screen,
  by,
}: {
  screen: Screen;
  by: number;
}) {
  const { pathname, state } = await goInHistory({ screen, by });
  expect(pathname).toBe('/login');
  expect(JSON.stringify(state)).not.toContain(USER_EMAIL);
  await expectPage({ screen, name: 'Log in' });
  await expect.element(getEmailField(screen)).toHaveValue('');
}

async function renderLoginWithEmail({
  handlers = [],
}: { handlers?: Parameters<typeof renderRoute>[0]['handlers'] } = {}) {
  const screen = await renderRoute({
    url: `/register?${RETURN_PATH_SEARCH}`,
    handlers: [refusesTakenEmail, ...handlers],
    // Unlike a memory history, it batches changes, which can lose one.
    shouldUseBrowserHistory: true,
  });
  await bringEmailToLogin(screen);
  return screen;
}

// The screen must show the register page, and refuse the email as taken.
async function bringEmailToLogin(screen: Screen) {
  await registerThroughForm({ screen });
  await screen.getByRole('link', { name: 'Log in instead' }).click();
  await expectPage({ screen, name: 'Log in' });
  await expect.element(getEmailField(screen)).toHaveValue(USER_EMAIL);
}

async function logInAndOutElsewhere({
  heldTab: { otherTab, checks, logInElsewhere },
  screen,
}: {
  heldTab: ReturnType<typeof openTabWithHeldChecks>;
  screen: Screen;
}) {
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);
  checks.answerCheck(SAME_USER_LOGIN_TOKEN);
  await expect.element(screen.getByRole('banner')).toBeVisible();
  await otherTab.logOut();
  await expectPage({ screen, name: 'Log in' });
}

it('takes the email and the return path along to login, with the focus in the password, when the email is taken', async () => {
  const screen = await renderRoute({
    url: `/register?${RETURN_PATH_SEARCH}`,
    handlers: [refusesTakenEmail],
  });
  await registerThroughForm({ screen });
  await expect.element(getEmailField(screen)).toHaveFocus();

  await userEvent.keyboard('{Tab}');
  await expect
    .element(screen.getByRole('link', { name: 'Log in instead' }))
    .toHaveFocus();
  await userEvent.keyboard('{Enter}');

  await expectPage({ screen, name: 'Log in' });
  await expect.element(getEmailField(screen)).toHaveValue(USER_EMAIL);
  await expect.element(getPasswordField(screen)).toHaveFocus();
  await expect.element(getPasswordField(screen)).toHaveValue('');
  expect(screen.router.state.location.href).toBe(
    `/login?${RETURN_PATH_SEARCH}`,
  );
});

it('removes the error with its link when the email changes', async () => {
  const screen = await renderRoute({
    url: '/register',
    handlers: [refusesTakenEmail],
  });
  const link = screen.getByRole('link', { name: 'Log in instead' });
  await registerThroughForm({ screen });
  await expect.element(link).toBeVisible();

  await getEmailField(screen).fill('someone-else@example.com');

  await expect.element(link).not.toBeInTheDocument();
});

it('logs in to the return path, and leaves no email on the login page it was brought to', async () => {
  const screen = await renderLoginWithEmail({
    handlers: [acceptsLogin, answersCurrentUser, acceptsLogout],
  });
  await getPasswordField(screen).fill(USER_PASSWORD);
  await screen.getByRole('button', { name: 'Log in' }).click();
  await expect.element(screen.getByRole('banner')).toBeVisible();
  expect(screen.router.state.location.href).toBe(RETURN_PATH);
  await screen.getByRole('button', { name: 'Log out' }).click();
  await expectPage({ screen, name: 'Log in' });

  // Past the page the User logged in to, which now redirects to login itself.
  await expectNoEmailOnReturn({ screen, by: -2 });
});

it('leaves no email on the login page it was brought to when the visitor goes on to register', async () => {
  const screen = await renderLoginWithEmail();
  await screen.getByRole('link', { name: 'Create an account' }).click();
  await expectPage({ screen, name: 'Create an account' });

  await expectNoEmailOnReturn({ screen, by: -1 });
});

it('shows no email when the visitor goes back to register and forward again', async () => {
  const screen = await renderLoginWithEmail();
  await goInHistory({ screen, by: -1 });
  await expectPage({ screen, name: 'Create an account' });

  await goInHistory({ screen, by: 1 });

  await expectPage({ screen, name: 'Log in' });
  await expect.element(getEmailField(screen)).toHaveValue('');
});

it('leaves no email on the login page it was brought to once somebody has logged in and out in another tab', async () => {
  const heldTab = openTabWithHeldChecks();
  const screen = await renderLoginWithEmail({ handlers: heldTab.handlers });

  await logInAndOutElsewhere({ heldTab, screen });

  await expectNoEmailOnReturn({ screen, by: -2 });
});

it('leaves no email on the login page it was brought to once the User who logged out here has logged in and out in another tab', async () => {
  const heldTab = openTabWithHeldChecks();
  const screen = await renderRoute({
    url: '/',
    handlers: [
      ...heldTab.handlers,
      refusesLaterRefreshes(),
      answersRefresh,
      answersCurrentUser,
      acceptsLogout,
      refusesTakenEmail,
    ],
    shouldUseBrowserHistory: true,
  });
  await screen.getByRole('button', { name: 'Log out' }).click();
  await screen.getByRole('link', { name: 'Create an account' }).click();
  await bringEmailToLogin(screen);

  await logInAndOutElsewhere({ heldTab, screen });

  await expectNoEmailOnReturn({ screen, by: -2 });
});

it('empties the email when another tab logs in and out before the login page has followed it', async () => {
  const { otherTab, handlers, logInElsewhere } = openTabWithHeldChecks();
  const screen = await renderLoginWithEmail({ handlers });
  await logInElsewhere(SAME_USER_LOGIN_TOKEN);

  await otherTab.logOut();

  await expect.element(getEmailField(screen)).toHaveValue('');
  // No second login page, which would leave the one with the email behind it.
  await goInHistory({ screen, by: -1 });
  await expectPage({ screen, name: 'Create an account' });
});

it('empties the email when another tab logs out while the page after login is still loading', async () => {
  const { otherTab, checks, handlers } = openTabWithHeldChecks({
    checkAnswers: { [ACCESS_TOKEN]: () => answerUser(CURRENT_USER) },
  });
  const screen = await renderLoginWithEmail({
    handlers: [...handlers, acceptsLogin],
  });
  await getPasswordField(screen).fill(USER_PASSWORD);
  await screen.getByRole('button', { name: 'Log in' }).click();
  await expect.poll(() => checks.getRequestCount(ACCESS_TOKEN)).toBe(1);

  await otherTab.logOut();

  await expect.element(getEmailField(screen)).toHaveValue('');
});

it('keeps the email, with the focus in the password, when the login page is reloaded', async () => {
  const beforeReload = await renderLoginWithEmail();

  playPageReload();
  const screen = await renderAgain(beforeReload);

  await expect.element(getEmailField(screen)).toHaveValue(USER_EMAIL);
  await expect.element(getPasswordField(screen)).toHaveFocus();
});

it('shows no email when the visitor comes back to the login page from another site', async () => {
  const beforeLeaving = await renderLoginWithEmail();

  const screen = await renderAgain(beforeLeaving);

  await expectPage({ screen, name: 'Log in' });
  await expect.element(getEmailField(screen)).toHaveValue('');
});
