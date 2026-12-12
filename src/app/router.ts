import { createAppRouter } from './createAppRouter.ts';
import { queryClient } from './queryClient.ts';

export const router = createAppRouter({ queryClient });
