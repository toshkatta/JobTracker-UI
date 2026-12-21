import type { components } from '@/shared/api/schema.d.ts';

export type JobApplication = components['schemas']['JobApplicationResponse'];

export type Status = JobApplication['status'];

// Every Status, in the order they happen in.
export const STATUSES = [
  'APPLIED',
  'INTERVIEW',
  'OFFER',
  'ACCEPTED',
  'REJECTED',
  'WITHDRAWN',
] as const satisfies readonly Status[];
