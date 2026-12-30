import { parseInstant } from '@/shared/time/instants.ts';

import type { JobApplication, Status } from './jobApplication.ts';

// A Job Application has gone quiet when it still waits for an answer and nobody
// has updated it for two weeks. `undefined` for any other.
export function describeQuietTime({
  status,
  updatedAt,
  now,
}: Pick<JobApplication, 'status' | 'updatedAt'> & { now: Date }):
  string | undefined {
  const days = Math.floor(
    (now.getTime() - parseInstant(updatedAt).getTime()) / DAY_MS,
  );
  return isWaitingForAnswer[status] && days >= QUIET_AFTER_DAYS
    ? `${days} days ago`
    : undefined;
}

// Always 24 hours, also when the clocks change in between.
const DAY_MS = 24 * 60 * 60 * 1000;
const QUIET_AFTER_DAYS = 14;

const isWaitingForAnswer = {
  APPLIED: true,
  INTERVIEW: true,
  OFFER: false,
  ACCEPTED: false,
  REJECTED: false,
  WITHDRAWN: false,
} satisfies Record<Status, boolean>;
