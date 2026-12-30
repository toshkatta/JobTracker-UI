import { expect, it } from 'vitest';
import type { Locator } from 'vitest/browser';

import { waitTwoFrames } from '@/test/frames.ts';
import { logInThroughForm, refusesLogin } from '@/test/logIn.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { emulateTouchScreen } from '@/test/touchScreen.ts';
import { setViewport } from '@/test/viewport.ts';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

// Tall enough for either card to be centred.
const TALL_WINDOW_HEIGHT = 1000;

function getBox(locator: Locator) {
  return locator.element().getBoundingClientRect();
}

async function showEveryRegisterError(screen: Screen) {
  await screen.getByLabelText('Password', { exact: true }).fill('short');
  await screen.getByRole('button', { name: 'Create account' }).click();
  await expect
    .element(screen.getByText('Enter your email.', { exact: true }))
    .toBeVisible();
}

it.each(['/login', '/register'])(
  "keeps the phone's keyboard from changing a shown password on %s",
  async (url) => {
    const screen = await renderRoute({ url });

    await screen.getByRole('button', { name: 'Show password' }).first().click();

    const password = screen.getByRole('textbox', {
      name: 'Password',
      exact: true,
    });
    await expect.element(password).toHaveAttribute('type', 'text');
    await expect.element(password).toHaveAttribute('autocapitalize', 'none');
    await expect.element(password).toHaveAttribute('autocorrect', 'off');
    await expect.element(password).toHaveAttribute('spellcheck', 'false');
  },
);

it.each([
  {
    url: '/login',
    errors: 'a form error',
    showErrors: async (screen: Screen) => {
      await logInThroughForm({ screen });
      await expect.element(screen.getByRole('alert')).toBeVisible();
    },
  },
  {
    url: '/register',
    errors: 'an error in every field',
    showErrors: showEveryRegisterError,
  },
])(
  'keeps the top of the card on $url in place with $errors, also after a resize',
  async ({ url, showErrors }) => {
    async function resizeAndGetTop(width: number) {
      await setViewport({ width, height: TALL_WINDOW_HEIGHT });
      await waitTwoFrames();
      return getBox(screen.getByRole('main')).top;
    }
    const screen = await renderRoute({ url, handlers: [refusesLogin] });
    await expect.element(screen.getByRole('main')).toBeVisible();
    const topOnDesktop = await resizeAndGetTop(1280);
    const { height } = getBox(screen.getByRole('main'));
    expect(topOnDesktop).toBeCloseTo((TALL_WINDOW_HEIGHT - height) / 2, 0);
    const topOnPhone = await resizeAndGetTop(350);

    await showErrors(screen);

    expect(await resizeAndGetTop(350)).toBeCloseTo(topOnPhone, 0);
    expect(await resizeAndGetTop(1280)).toBeCloseTo(topOnDesktop, 0);
  },
);

it('keeps the card below the theme toggle on a phone too short for it, with every error showing', async () => {
  await emulateTouchScreen();
  await setViewport({ width: 350, height: 500 });
  const screen = await renderRoute({ url: '/register' });
  await showEveryRegisterError(screen);
  await waitTwoFrames();
  window.scrollTo(0, 0);

  const toggle = screen.getByRole('button', { name: /^Switch to/ });
  expect(getBox(screen.getByRole('main')).top).toBeGreaterThan(
    getBox(toggle).bottom,
  );
});
