import type { ApiMiddleware } from '@/shared/api/client.ts';

import { refreshSession } from './refreshSession.ts';
import { expireSession, readSession } from './session.ts';

// The backend makes these public and ignores the header on them, so the token
// goes only to the routes that read it.
const PUBLIC_API_PATH_PREFIX = '/api/auth/';

// A copy of each protected request and the token it was sent with, so a
// refused one can be sent again after a refresh. The copy is needed because
// fetch reads a request's body as it sends it, and a read body can't be sent
// twice. The key is the request onRequest returned, which openapi-fetch
// passes back to onResponse.
type SentRequest = { accessToken: string; copy: Request };

const sentRequests = new WeakMap<Request, SentRequest>();

// Registered once on the shared API client: every protected request carries
// the access token and, when that has expired, is retried once after a
// refresh, so features never handle tokens.
export const authMiddleware: ApiMiddleware = {
  onRequest: ({ request }) => {
    const session = readSession();
    if (
      session.status !== 'authenticated' ||
      new URL(request.url).pathname.startsWith(PUBLIC_API_PATH_PREFIX)
    ) {
      return undefined;
    }
    const sent = authorizeRequest({
      request,
      accessToken: session.accessToken,
    });
    sentRequests.set(sent, {
      accessToken: session.accessToken,
      copy: sent.clone(),
    });
    return sent;
  },
  onResponse: async ({ request, response, options }) => {
    const sent = sentRequests.get(request);
    sentRequests.delete(request);
    if (response.status !== 401 || sent === undefined) {
      return undefined;
    }
    const accessToken = await findRetryToken({
      refusedToken: sent.accessToken,
    });
    if (accessToken === undefined) {
      return undefined;
    }
    // The client's own fetch skips the middleware, so a retry that is
    // refused again is never retried a second time. Called unbound, as
    // window.fetch must be.
    const { fetch } = options;
    return fetch(authorizeRequest({ request: sent.copy, accessToken }));
  },
  onError: ({ request }) => {
    sentRequests.delete(request);
    return undefined;
  },
};

function authorizeRequest({
  request,
  accessToken,
}: {
  request: Request;
  accessToken: string;
}) {
  const headers = new Headers(request.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  return new Request(request, { headers });
}

// The token to retry a refused request with, or none once the session has
// ended. A request refused with a token another request has already
// refreshed takes the new one without spending the Refresh Token again.
async function findRetryToken({ refusedToken }: { refusedToken: string }) {
  const currentToken = readAccessToken();
  if (currentToken !== refusedToken) {
    return currentToken;
  }
  const outcome = await refreshSession();
  if (outcome === 'refreshed') {
    return readAccessToken();
  }
  if (outcome === 'unanswered') {
    // The refresh may never have reached the backend, so the session stays:
    // the refused request fails as unanswered, and the next 401 tries again.
    throw new Error('The session refresh got no answer');
  }
  // Every request refused at the same moment waits for the same refused
  // refresh; only the first ends the session.
  if (readAccessToken() !== undefined) {
    expireSession();
  }
  return undefined;
}

function readAccessToken() {
  const session = readSession();
  return session.status === 'authenticated' ? session.accessToken : undefined;
}
