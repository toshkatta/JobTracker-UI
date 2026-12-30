import { z } from 'zod';

// A history entry outlives the version of the app that wrote it.
const loginStateSchema = z.object({
  carriedEmail: z.string().optional().catch(undefined),
});

export function getCarriedEmail(historyState: object) {
  return loginStateSchema.parse(historyState).carriedEmail;
}
