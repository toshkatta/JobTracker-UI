import { createFileRoute } from '@tanstack/react-router';

import { leaveUnknownPage } from '../-leaveUnknownPage.ts';

// Every URL no other route matches.
export const Route = createFileRoute('/_session/$')({
  beforeLoad: ({ location }) => leaveUnknownPage({ href: location.href }),
});
