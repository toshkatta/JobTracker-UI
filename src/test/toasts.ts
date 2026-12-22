import type { renderRoute } from './renderRoute.tsx';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

// The toasts on screen, whether or not a modal makes them inert.
export function getToasts(screen: Screen) {
  return screen
    .getByRole('region', { name: /^Notifications/ })
    .getByRole('listitem');
}
