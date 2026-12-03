import { createRootRoute, Outlet } from '@tanstack/react-router';
import { useLayoutEffect } from 'react';

import { applyStartingTheme } from '@/shared/theme/theme.ts';

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  // A layout effect, so the theme is on <html> before the browser paints.
  useLayoutEffect(() => {
    applyStartingTheme();
  }, []);

  return <Outlet />;
}
