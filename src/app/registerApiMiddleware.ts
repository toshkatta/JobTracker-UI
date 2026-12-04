import { authMiddleware } from '@/features/auth/index.ts';
import { registerApiMiddleware } from '@/shared/api/client.ts';

// Runs once, when the app's modules load. The client is shared by the app and
// every route test, so both send requests through the same middleware.
registerApiMiddleware(authMiddleware);
