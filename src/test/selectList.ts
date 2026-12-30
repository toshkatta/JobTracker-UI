import { page, type Locator } from 'vitest/browser';

import type { renderRoute } from './renderRoute.tsx';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

// The popup is what animates. It has no role of its own, so it's found from the
// open list inside it.
export function getSelectPopup(screen: Screen): Locator {
  const popup = screen.getByRole('listbox').element().parentElement;
  if (popup === null) {
    throw new Error('The open list has no popup around it.');
  }
  return page.elementLocator(popup);
}
