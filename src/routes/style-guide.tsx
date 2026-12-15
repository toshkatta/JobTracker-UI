import { createFileRoute } from '@tanstack/react-router';

import { settleSession } from '@/features/auth/index.ts';
import { StyleGuidePage } from '@/features/style-guide/index.ts';

import { leaveUnknownPage } from './-leaveUnknownPage.ts';

// A development tool: in a production build it is an unknown page. It sits
// outside the session layout, so it settles the session itself first.
export const Route = createFileRoute('/style-guide')({
  beforeLoad: async ({ location }) => {
    if (!import.meta.env.DEV) {
      await settleSession();
      leaveUnknownPage({ href: location.href });
    }
  },
  component: StyleGuidePage,
});
