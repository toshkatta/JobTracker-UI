import { createFileRoute } from '@tanstack/react-router';

import {
  JobApplicationListPage,
  listSearchSchema,
  toListView,
} from '@/features/job-applications/index.ts';

export const Route = createFileRoute('/_session/_protected/')({
  validateSearch: listSearchSchema,
  component: JobApplicationListRoute,
});

function JobApplicationListRoute() {
  const search = Route.useSearch();
  return (
    <JobApplicationListPage view={toListView(search)} dialog={search.dialog} />
  );
}
