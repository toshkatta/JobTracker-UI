import { createFileRoute, notFound } from '@tanstack/react-router';

import { StyleGuidePage } from '@/features/style-guide/index.ts';

// A development tool: a production build falls through to not-found.
export const Route = createFileRoute('/style-guide')({
  beforeLoad: () => {
    if (!import.meta.env.DEV) {
      throw notFound();
    }
  },
  component: StyleGuidePage,
});
