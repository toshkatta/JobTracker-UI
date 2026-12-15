import { formatDate, parseInstant } from '@/shared/time/instants.ts';
import { Badge } from '@/shared/ui/Badge.tsx';
import { EuroAmount } from '@/shared/ui/EuroAmount.tsx';
import { SummaryCard } from '@/shared/ui/SummaryCard.tsx';

import type { JobApplication } from '../domain/jobApplication.ts';
import type { ListSearch } from '../domain/listSearch.ts';
import { formatSalary } from '../domain/salary.ts';
import { statusBadges } from '../domain/statusBadges.ts';

type JobApplicationCardProps = {
  jobApplication: JobApplication;
  // The list view the card is in, for the detail page's way back.
  listSearch: ListSearch;
};

export function JobApplicationCard({
  jobApplication,
  listSearch,
}: JobApplicationCardProps) {
  const { id, company, position, status, salary, appliedOn, updatedAt } =
    jobApplication;

  return (
    <SummaryCard
      link={{
        to: '/job-applications/$id',
        params: { id },
        state: { listSearch },
      }}
      title={company}
      subtitle={position}
      corner={<Badge {...statusBadges[status]} />}
      details={[
        { label: 'Applied On', value: formatDate(parseInstant(appliedOn)) },
        {
          label: 'Salary',
          // The API stores a bare number; every salary is shown in euros.
          value: (
            <EuroAmount amount={formatSalary(salary)} missingText="not set" />
          ),
        },
        { label: 'Last updated', value: formatDate(parseInstant(updatedAt)) },
      ]}
    />
  );
}
