import { redirect } from '@tanstack/react-router';

import { isLoggedIn, loginSearchFor } from '@/features/auth/index.ts';
import { notify } from '@/shared/ui/notify.ts';

// For a URL that matches no page, once the session is settled. A logged-out
// visitor logs in first, and comes back here to be sent home.
export function leaveUnknownPage({ href }: { href: string }): never {
  if (!isLoggedIn()) {
    throw redirect({ to: '/login', search: loginSearchFor(href) });
  }
  notify.info("That page doesn't exist.");
  throw redirect({ to: '/' });
}
