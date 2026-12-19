import type { ReactNode } from 'react';

import { formatDateTime, parseInstant } from '@/shared/time/instants.ts';
import { Badge } from '@/shared/ui/Badge.tsx';
import { Card } from '@/shared/ui/Card.tsx';
import { CardActions } from '@/shared/ui/CardActions.tsx';
import { EuroAmount } from '@/shared/ui/EuroAmount.tsx';
import { Summary } from '@/shared/ui/Summary.tsx';

import type { JobApplication } from '../domain/jobApplication.ts';
import { formatSalary } from '../domain/salary.ts';
import { statusBadges } from '../domain/statusBadges.ts';

type JobApplicationDetailsProps = {
  jobApplication: JobApplication;
  actions: ReactNode;
};

export function JobApplicationDetails({
  jobApplication,
  actions,
}: JobApplicationDetailsProps) {
  const { company, position, status, salary, appliedOn, createdAt, updatedAt } =
    jobApplication;

  return (
    <Card>
      <Summary
        title={company}
        titleLevel={1}
        subtitle={position}
        corner={<Badge {...statusBadges[status]} />}
        details={[
          {
            label: 'Applied On',
            value: formatDateTime(parseInstant(appliedOn)),
          },
          {
            label: 'Salary',
            // The API stores a bare number; every salary is shown in euros.
            value: (
              <EuroAmount amount={formatSalary(salary)} missingText="not set" />
            ),
          },
          { label: 'Created', value: formatDateTime(parseInstant(createdAt)) },
          {
            // The API moves updatedAt only when the details change, never
            // for Note activity.
            label: 'Details updated',
            value: formatDateTime(parseInstant(updatedAt)),
          },
        ]}
      />
      <CardActions>{actions}</CardActions>
    </Card>
  );
}
