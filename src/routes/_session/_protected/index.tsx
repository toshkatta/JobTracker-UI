import { createFileRoute } from '@tanstack/react-router';

import { JobApplicationListPage } from '@/features/job-applications/index.ts';

export const Route = createFileRoute('/_session/_protected/')({
  component: JobApplicationListPage,
});
