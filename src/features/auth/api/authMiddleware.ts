import type { ApiMiddleware } from '@/shared/api/client.ts';

import { readSession } from './session.ts';

// The backend makes these public and ignores the header on them, so the token
// goes only to the routes that read it.
const PUBLIC_API_PATH_PREFIX = '/api/auth/';

// Registered once on the shared API client: every protected request carries
// the access token, so features never handle tokens.
export const authMiddleware: ApiMiddleware = {
  onRequest: ({ request }) => {
    const session = readSession();
    if (
      session.status !== 'authenticated' ||
      new URL(request.url).pathname.startsWith(PUBLIC_API_PATH_PREFIX)
    ) {
      return undefined;
    }
    const headers = new Headers(request.headers);
    headers.set('Authorization', `Bearer ${session.accessToken}`);
    return new Request(request, { headers });
  },
};
