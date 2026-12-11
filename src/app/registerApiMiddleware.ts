import { authMiddleware } from '@/features/auth/index.ts';
import { registerApiMiddleware } from '@/shared/api/client.ts';

// Runs on module load, so the app and every route test share the middleware.
registerApiMiddleware(authMiddleware);
