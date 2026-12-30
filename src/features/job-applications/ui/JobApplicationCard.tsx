import { getScrollPosition } from '@/shared/page/scrollPosition.ts';
import { formatDate, parseInstant } from '@/shared/time/instants.ts';
import { Badge } from '@/shared/ui/Badge.tsx';
import { EuroAmount } from '@/shared/ui/EuroAmount.tsx';
import { Flag } from '@/shared/ui/icons.ts';
import { SummaryCard } from '@/shared/ui/SummaryCard.tsx';

import type { JobApplication } from '../domain/jobApplication.ts';
import type { ListSearch } from '../domain/listSearch.ts';
import { formatSalary } from '../domain/salary.ts';
import { statusBadges } from '../domain/statusBadges.ts';
import { useQuietTime } from './useQuietTime.ts';

type JobApplicationCardProps = {
  jobApplication: JobApplication;
  // The list view the card is in, for the detail page's way back.
  listSearch: ListSearch;
};

export function JobApplicationCard({
  jobApplication,
  listSearch,
}: JobApplicationCardProps) {
  const {
    id,
    company,
    position,
    status,
    salary,
    appliedOn,
    updatedAt,
    hasImportantNote,
  } = jobApplication;
  const quietTime = useQuietTime({ status, updatedAt });

  return (
    <SummaryCard
      link={{
        to: '/job-applications/$id',
        params: { id },
        // A function, so the position is read at the click, not only at render.
        state: () => ({ listSearch, listPosition: getScrollPosition() }),
      }}
      title={company}
      titleIcon={
        hasImportantNote
          ? { tone: 'accent', icon: Flag, label: 'Has an important note' }
          : undefined
      }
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
        {
          label: 'Last Updated',
          value: quietTime ?? formatDate(parseInstant(updatedAt)),
          tone: quietTime === undefined ? undefined : 'orange',
        },
      ]}
    />
  );
}
