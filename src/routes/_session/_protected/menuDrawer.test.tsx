import { expect, it, onTestFinished } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { waitForAnimations } from '@/shared/ui/waitForAnimations.ts';
import { holdAnimationsAt, holdClosing } from '@/test/animations.ts';
import { waitTwoFrames } from '@/test/frames.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  answersJobApplications,
  LIST_HEADING,
  pageOf,
} from '@/test/jobApplications.ts';
import { answersRefresh, CURRENT_USER, LONG_EMAIL } from '@/test/logIn.ts';
import {
  expectCannotClose,
  expectStaysOpen,
  getDiscardConfirmation,
} from '@/test/modals.ts';
import { nextResolvedLocation } from '@/test/navigation.ts';
import { renderAcmeNotes } from '@/test/renderAcmeNotes.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { getToasts } from '@/test/toasts.ts';
import { HEADER_CONTROLS_WIDTH, setViewport } from '@/test/viewport.ts';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

const PHONE_WIDTH = 375;

const BACKDROP_POSITION = { x: 5, y: 300 };

function acceptsLogoutAfter(answerAllowed: Promise<void>) {
  return http.post('/api/auth/web/logout', async ({ response }) => {
    await answerAllowed;
    return response(204).empty();
  });
}

async function renderOnPhone({
  handlers = [],
}: Pick<Parameters<typeof renderRoute>[0], 'handlers'> = {}) {
  await setViewport({ width: PHONE_WIDTH });
  const screen = await renderRoute({
    url: '/',
    handlers: [
      ...handlers,
      answersRefresh,
      http.get('/api/users/me', ({ response }) =>
        response(200).json({ ...CURRENT_USER, email: LONG_EMAIL }),
      ),
      answersJobApplications(pageOf({ content: [ACME] })),
    ],
  });
  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  return screen;
}

function getMenuButton(screen: Screen) {
  return screen.getByRole('button', { name: 'Open menu' });
}

function getDrawer(screen: Screen) {
  return screen.getByRole('dialog', { name: 'Menu' });
}

function getCloseButton(screen: Screen) {
  return getDrawer(screen).getByRole('button', { name: 'Close menu' });
}

function getLogOutRow(screen: Screen) {
  return getDrawer(screen).getByRole('button', { name: 'Log out' });
}

// Where the drawer is, and how see-through, early in its opening or closing.
function getMotion(screen: Screen) {
  const drawer = getDrawer(screen).element();
  return {
    isOffTheEdge: drawer.getBoundingClientRect().right > window.innerWidth,
    isFading: Number(getComputedStyle(drawer).opacity) < 1,
  };
}

// The backdrop is what the drawer leaves uncovered, at the window's left.
async function clickBackdrop() {
  await userEvent.click(document.documentElement, {
    position: BACKDROP_POSITION,
    force: true,
  });
}

async function openMenu(screen: Screen) {
  await getMenuButton(screen).click();
  await expect.element(getDrawer(screen)).toBeVisible();
}

it('moves the email, the theme toggle and Log out from the header into the menu', async () => {
  const screen = await renderOnPhone();
  await expect
    .element(screen.getByRole('button', { name: 'Log out' }))
    .not.toBeInTheDocument();
  await expect
    .element(screen.getByRole('button', { name: /theme/ }))
    .not.toBeInTheDocument();
  await expect
    .element(screen.getByRole('banner').getByText(LONG_EMAIL).first())
    .not.toBeVisible();

  await openMenu(screen);

  const drawer = getDrawer(screen);
  const email = drawer.getByText(LONG_EMAIL, { exact: true });
  await expect.element(drawer.getByText('Signed in as')).toBeVisible();
  await expect.element(email).toBeInViewport({ ratio: 1 });
  expect(email.element().scrollWidth).toBeLessThanOrEqual(
    email.element().clientWidth,
  );
  await expect
    .element(drawer.getByRole('button', { name: 'Dark theme' }))
    .toBeVisible();
  await expect.element(getLogOutRow(screen)).toBeVisible();
});

it.each([
  { way: 'Escape', close: () => userEvent.keyboard('{Escape}') },
  {
    way: 'the close button',
    close: (screen: Screen) => getCloseButton(screen).click(),
  },
  { way: 'a click on the backdrop', close: clickBackdrop },
])(
  'moves focus to the close button, and back to "Open menu" after $way',
  async ({ close }) => {
    const screen = await renderOnPhone();
    await openMenu(screen);
    await expect.element(getCloseButton(screen)).toHaveFocus();

    await close(screen);

    await expect.element(getDrawer(screen)).not.toBeInTheDocument();
    await expect.element(getMenuButton(screen)).toHaveFocus();
  },
);

it('stays open when a press that starts on the email ends on the backdrop', async () => {
  const screen = await renderOnPhone();
  await openMenu(screen);
  // A drag started while the drawer slides in would miss the email.
  await waitForAnimations(getDrawer(screen).element());

  await userEvent.dragAndDrop(
    getDrawer(screen).getByText(LONG_EMAIL),
    document.documentElement,
    { targetPosition: BACKDROP_POSITION, force: true },
  );

  await expectStaysOpen(getDrawer(screen));
});

it('stays open while its theme toggle switches the theme', async () => {
  onTestFinished(() => {
    delete document.documentElement.dataset.theme;
  });
  const screen = await renderOnPhone();
  await openMenu(screen);
  const drawer = getDrawer(screen);

  await drawer.getByRole('button', { name: 'Dark theme' }).click();

  await expect
    .element(drawer.getByRole('button', { name: 'Light theme' }))
    .toBeVisible();
  await expectStaysOpen(drawer);
});

it('stays open with Log out loading until the logout is answered, then lands on login', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderOnPhone({
    handlers: [acceptsLogoutAfter(answerAllowed)],
  });
  await openMenu(screen);

  await getLogOutRow(screen).click();

  await expect.element(getLogOutRow(screen)).toBeDisabled();
  await expect
    .element(getLogOutRow(screen))
    .toHaveAttribute('aria-busy', 'true');
  await expectCannotClose(getDrawer(screen));
  await getCloseButton(screen).click();
  await clickBackdrop();
  await expectStaysOpen(getDrawer(screen));

  allowAnswer();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
});

it.each([
  {
    failure: 'the server fails',
    answer: () => new Response(null, { status: 503 }),
  },
  { failure: 'the server is unreachable', answer: () => Response.error() },
])(
  'closes the menu and then says logging out failed when $failure',
  async ({ answer }) => {
    const screen = await renderOnPhone({
      handlers: [
        http.post('/api/auth/web/logout', ({ response }) =>
          response.untyped(answer()),
        ),
      ],
    });
    await openMenu(screen);

    const closing = await holdClosing(getDrawer(screen));
    await getLogOutRow(screen).click();

    await closing.expectClosingHeld();
    expect(getToasts(screen).all()).toHaveLength(0);
    closing.finishClosing();
    await expect
      .element(getToasts(screen))
      .toHaveTextContent("Couldn't log out. Try again.");
    await expect.element(getMenuButton(screen)).toHaveFocus();
    expect(screen.router.state.location.pathname).toBe('/');
  },
);

it('closes when the window widens, showing the controls in the header', async () => {
  const screen = await renderOnPhone();
  await openMenu(screen);
  const header = screen.getByRole('banner');

  await setViewport({ width: HEADER_CONTROLS_WIDTH });

  await expect.element(getDrawer(screen)).not.toBeInTheDocument();
  await expect
    .element(header.getByText(LONG_EMAIL, { exact: true }))
    .toBeVisible();
  await expect
    .element(header.getByRole('button', { name: 'Switch to dark theme' }))
    .toBeVisible();
  await expect
    .element(header.getByRole('button', { name: 'Log out' }))
    .toBeVisible();
  await expect.element(getMenuButton(screen)).not.toBeInTheDocument();
  await expect
    .element(header.getByRole('link', { name: 'JobTracker' }))
    .toHaveFocus();
});

it('closes when the window widens during a logout, which the header then shows', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderOnPhone({
    handlers: [acceptsLogoutAfter(answerAllowed)],
  });
  await openMenu(screen);
  await getLogOutRow(screen).click();
  await expect.element(getLogOutRow(screen)).toBeDisabled();

  await setViewport({ width: HEADER_CONTROLS_WIDTH });

  await expect.element(getDrawer(screen)).not.toBeInTheDocument();
  await expect
    .element(
      screen.getByRole('banner').getByRole('button', { name: 'Log out' }),
    )
    .toHaveAttribute('aria-busy', 'true');
  allowAnswer();
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
});

it('leaves the focus to the home link when a logout fails while the widened window closes the menu', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderOnPhone({
    handlers: [
      http.post('/api/auth/web/logout', async ({ response }) => {
        await answerAllowed;
        return response.untyped(new Response(null, { status: 500 }));
      }),
    ],
  });
  await openMenu(screen);
  const closing = await holdClosing(getDrawer(screen));
  const logOut = getLogOutRow(screen);
  await logOut.click();
  await expect.element(logOut).toBeDisabled();
  await setViewport({ width: HEADER_CONTROLS_WIDTH });
  await closing.expectClosingHeld();

  allowAnswer();

  await expect
    .element(
      screen.getByRole('banner').getByRole('button', { name: 'Log out' }),
    )
    .toBeEnabled();
  await waitTwoFrames();
  expect(document.activeElement).toBe(document.body);
  closing.finishClosing();
  await expect
    .element(
      screen.getByRole('banner').getByRole('link', { name: 'JobTracker' }),
    )
    .toHaveFocus();
});

it('closes when back leaves the page under it', async () => {
  const screen = await renderOnPhone();
  await screen.getByRole('button', { name: 'Sort ascending' }).click();
  await openMenu(screen);

  const backResolved = nextResolvedLocation(screen.router);
  screen.router.history.back();
  await backResolved;

  await expect.element(getDrawer(screen)).not.toBeInTheDocument();
  await expect.element(getMenuButton(screen)).toHaveFocus();
});

it.each([
  {
    motion: 'slides in from the right and out again',
    reducedMotion: null,
    expected: { isOffTheEdge: true, isFading: false },
  },
  {
    motion: 'only fades in and out with reduced motion',
    reducedMotion: 'reduce',
    expected: { isOffTheEdge: false, isFading: true },
  },
] as const)('$motion', async ({ reducedMotion, expected }) => {
  onTestFinished(() => commands.emulateReducedMotion(null));
  await commands.emulateReducedMotion(reducedMotion);
  const screen = await renderOnPhone();
  const stopHolding = holdAnimationsAt({
    container: page.elementLocator(document.body),
    ms: 50,
  });

  await getMenuButton(screen).click();

  await expect.poll(() => getMotion(screen)).toEqual(expected);
  stopHolding();
  const drawer = getDrawer(screen);
  drawer
    .element()
    .getAnimations({ subtree: true })
    .forEach((animation) => animation.finish());
  const closing = await holdClosing(drawer);

  await userEvent.keyboard('{Escape}');

  await closing.expectClosingHeld();
  expect(getMotion(screen)).toEqual(expected);
  closing.finishClosing();
  await expect.element(drawer).not.toBeInTheDocument();
});

it('asks over the open menu before Log out loses a half-written Note', async () => {
  await setViewport({ width: PHONE_WIDTH });
  const screen = await renderAcmeNotes();
  const content = screen.getByRole('textbox', { name: 'New note' });
  await content.fill('Call back on');
  await openMenu(screen);

  await getLogOutRow(screen).click();

  const confirmation = getDiscardConfirmation(screen);
  await confirmation.getByRole('button', { name: 'Keep editing' }).click();
  await expect.element(confirmation).not.toBeInTheDocument();
  await expect.element(getLogOutRow(screen)).toHaveFocus();
  await expectStaysOpen(getDrawer(screen));
  await getCloseButton(screen).click();
  await expect.element(content).toHaveValue('Call back on');
});
