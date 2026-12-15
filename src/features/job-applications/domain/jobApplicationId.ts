import { z } from 'zod';

// Any 8-4-4-4-12 hex id, in either case, as the API reads it. The API answers
// any other id with 400, not 404, so a link holding one is turned away first.
const jobApplicationIdSchema = z.guid();

export function isJobApplicationId(value: string): boolean {
  return jobApplicationIdSchema.safeParse(value).success;
}
