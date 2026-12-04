import { createFileRoute } from '@tanstack/react-router';

import { HomePage } from '@/features/api-status/index.ts';

export const Route = createFileRoute('/_protected/')({
  component: HomePage,
});
