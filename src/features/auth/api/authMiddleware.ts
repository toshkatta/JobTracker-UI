import type { ApiMiddleware } from '@/shared/api/client.ts';

import { renewSession } from './renewSession.ts';
import { expireSession, readSession } from './session.ts';

// The backend makes these public and ignores the header on them, so the token
// goes only to the routes that read it.
const PUBLIC_API_PATH_PREFIX = '/api/auth/';

// What a protected request needs to be sent again after a renewal, keyed by
// the request the middleware sent: fetch consumes a request's body, so the
// retry is built from a copy taken before sending.
type SentRequest = { accessToken: string; copy: Request };

const sentRequests = new WeakMap<Request, SentRequest>();

// Registered once on the shared API client: every protected request carries
// the access token and is renewed and retried once when it has expired, so
// features never handle tokens.
export const authMiddleware: ApiMiddleware = {
  onRequest: ({ request }) => {
    const session = readSession();
    if (
      session.status !== 'authenticated' ||
      new URL(request.url).pathname.startsWith(PUBLIC_API_PATH_PREFIX)
    ) {
      return undefined;
    }
    const sent = withAccessToken({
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
    const accessToken = await renewedAccessToken({
      refusedToken: sent.accessToken,
    });
    if (accessToken === undefined) {
      return undefined;
    }
    // The client's own fetch skips the middleware, so a retry that is
    // refused again is never retried a second time. Called unbound, as
    // window.fetch must be.
    const { fetch } = options;
    return fetch(withAccessToken({ request: sent.copy, accessToken }));
  },
  onError: ({ request }) => {
    sentRequests.delete(request);
    return undefined;
  },
};

function withAccessToken({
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
// ended. A request refused with a token another request has already renewed
// takes the new one without spending the refresh token again.
async function renewedAccessToken({ refusedToken }: { refusedToken: string }) {
  const current = readSession();
  if (current.status !== 'authenticated') {
    return undefined;
  }
  if (current.accessToken !== refusedToken) {
    return current.accessToken;
  }
  if (await renewSession()) {
    return accessTokenOf(readSession());
  }
  // Every request refused at the same moment waits for the same failed
  // renewal; only the first ends the session.
  if (readSession().status === 'authenticated') {
    expireSession();
  }
  return undefined;
}

function accessTokenOf(session: ReturnType<typeof readSession>) {
  return session.status === 'authenticated' ? session.accessToken : undefined;
}
