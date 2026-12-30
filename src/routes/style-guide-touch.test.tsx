import { expect, it } from 'vitest';
import type { Locator } from 'vitest/browser';

import { renderRoute } from '@/test/renderRoute.tsx';
import { emulateTouchScreen } from '@/test/touchScreen.ts';
import { setViewport } from '@/test/viewport.ts';

const NARROW_PHONE_WIDTH = 320;

function getHeight(locator: Locator) {
  return locator.element().getBoundingClientRect().height;
}

it('makes buttons and fields taller on a touch screen, all equally tall and an icon-only one square', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const iconOnlyButton = screen.getByRole('button', {
    name: 'Mark',
    exact: true,
  });
  const controls = [
    screen.getByRole('button', { name: 'Add job application' }),
    iconOnlyButton,
    screen.getByRole('textbox', { name: 'Email' }).first(),
    screen.getByRole('combobox').first(),
  ];
  await expect.element(controls[0]).toBeVisible();
  const heightsWithMouse = controls.map(getHeight);

  await emulateTouchScreen();

  const heights = controls.map(getHeight);
  expect(Math.min(...heights)).toBeGreaterThan(Math.max(...heightsWithMouse));
  expect(new Set(heights).size).toBe(1);
  const { width, height } = iconOnlyButton.element().getBoundingClientRect();
  expect(width).toBe(height);
});

it('makes a button inside a field taller on a touch screen, but no taller than the field', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const showPassword = screen
    .getByRole('button', { name: 'Show password' })
    .first();
  const password = screen.getByRole('textbox', { name: 'Password' }).first();
  await expect.element(showPassword).toBeVisible();
  const heightWithMouse = getHeight(showPassword);

  await emulateTouchScreen();

  expect(getHeight(showPassword)).toBeGreaterThan(heightWithMouse);
  expect(getHeight(showPassword)).toBeLessThan(getHeight(password));
});

it('keeps "Page X of Y" on one line between the larger buttons in a 320px window', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const position = screen.getByText('Page 1 of 5', { exact: true });
  await expect.element(position).toBeVisible();
  const heightOfOneLine = getHeight(position);

  await setViewport({ width: NARROW_PHONE_WIDTH });
  await emulateTouchScreen();

  expect(getHeight(position)).toBe(heightOfOneLine);
});
