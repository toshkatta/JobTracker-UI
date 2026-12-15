import type { components } from '@/shared/api/schema.d.ts';

export type JobApplication = components['schemas']['JobApplicationResponse'];

export type Status = JobApplication['status'];
