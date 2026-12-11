import type { ApiMiddleware } from '@/shared/api/client.ts';

import { refreshSession } from './refreshSession.ts';
import { expireSession, getAccessToken, getSession } from './session.ts';

const PUBLIC_API_PATH_PREFIX = '/api/auth/';

// fetch consumes a request's body as it sends it, so a retry needs a copy made
// before sending. Keyed by the request onRequest returns, which openapi-fetch
// passes back to onResponse.
type SentRequest = { accessToken: string; copy: Request };

const sentRequests = new WeakMap<Request, SentRequest>();

export const authMiddleware: ApiMiddleware = {
  onRequest: ({ request }) => {
    const session = getSession();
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
    // options.fetch skips the middleware, so a retry is never retried again.
    // Called unbound, as window.fetch must be.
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

// Another request may have refreshed already: its token is reused rather than
// spending the Refresh Token again.
async function findRetryToken({ refusedToken }: { refusedToken: string }) {
  const currentToken = getAccessToken();
  if (currentToken !== refusedToken) {
    return currentToken;
  }
  const outcome = await refreshSession();
  if (outcome === 'refreshed') {
    return getAccessToken();
  }
  if (outcome === 'unanswered') {
    // The refresh may never have reached the backend, so the cookie may still
    // be good: the session stays, and the next 401 tries again.
    throw new Error('The session refresh got no answer');
  }
  // Requests refused together share one refused refresh; the first ends the
  // session.
  if (getAccessToken() !== undefined) {
    expireSession();
  }
  return undefined;
}
