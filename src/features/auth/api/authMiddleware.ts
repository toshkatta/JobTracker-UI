import type { ApiMiddleware } from '@/shared/api/client.ts';

import { createBearerHeader, getBearerToken } from './bearerHeader.ts';
import { isLoginBeingChecked } from './loginCheck.ts';
import { refreshSession } from './refreshSession.ts';
import {
  expireSession,
  getAccessToken,
  watchForSessionEnd,
} from './session.ts';
import { waitForever } from './waitForever.ts';

const PUBLIC_API_PATH_PREFIX = '/api/auth/';

// fetch consumes a request's body as it sends it, so a retry needs a copy.
// Keyed by the request onRequest returns; openapi-fetch hands it to onResponse.
type SentRequest = {
  accessToken: string;
  copy: Request;
  // An ordinary request waits here until the tab knows who is logged in.
  shouldRetry: () => Promise<boolean>;
};

const sentRequests = new WeakMap<Request, SentRequest>();

export const authMiddleware: ApiMiddleware = {
  onRequest: ({ request }) => {
    if (new URL(request.url).pathname.startsWith(PUBLIC_API_PATH_PREFIX)) {
      return undefined;
    }
    const checkedToken = getBearerToken(request);
    return checkedToken === undefined
      ? prepareOnceUserIsKnown(request)
      : prepareLoginCheck({ request, accessToken: checkedToken });
  },
  onResponse: async ({ request, response, options }) => {
    const sent = sentRequests.get(request);
    sentRequests.delete(request);
    if (response.status !== 401 || sent === undefined) {
      return undefined;
    }
    await renewAccessToken({ refusedToken: sent.accessToken });
    if (getAccessToken() === undefined || !(await sent.shouldRetry())) {
      return undefined;
    }
    // Asked again: another login may have come in while the retry waited.
    const accessToken = getAccessToken();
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

// After a login in another tab, requests wait until this tab knows who logged in.
async function prepareOnceUserIsKnown(request: Request) {
  const waitForSameUser = watchForSameUser();
  await waitForSameUser();
  const accessToken = getAccessToken();
  if (accessToken === undefined) {
    return undefined;
  }
  const sent = authorizeRequest({ request, accessToken });
  sentRequests.set(sent, {
    accessToken,
    copy: sent.clone(),
    shouldRetry: async () => {
      await waitForSameUser();
      return true;
    },
  });
  return sent;
}

// The function it returns waits until the tab knows who is logged in. It never
// resolves if the User has changed.
function watchForSameUser() {
  const hasSessionEnded = watchForSessionEnd();
  return async function waitForSameUser() {
    if (await hasSessionEnded()) {
      await waitForever();
    }
  };
}

function authorizeRequest({
  request,
  accessToken,
}: {
  request: Request;
  accessToken: string;
}) {
  const headers = new Headers(request.headers);
  headers.set(
    'Authorization',
    createBearerHeader({ accessToken }).Authorization,
  );
  return new Request(request, { headers });
}

// A later login makes this one's answer useless.
function prepareLoginCheck({
  request,
  accessToken,
}: {
  request: Request;
  accessToken: string;
}) {
  sentRequests.set(request, {
    accessToken,
    copy: request.clone(),
    shouldRetry: () => Promise.resolve(isLoginBeingChecked({ accessToken })),
  });
  return undefined;
}

async function renewAccessToken({ refusedToken }: { refusedToken: string }) {
  // Another request may have refreshed already: its token is reused rather than
  // spending the Refresh Token again.
  if (getAccessToken() !== refusedToken) {
    return;
  }
  const outcome = await refreshSession();
  if (outcome === 'unanswered') {
    // The refresh may never have reached the backend, so the cookie may still
    // be good: the session stays, and the next 401 tries again.
    throw new Error('The session refresh got no answer');
  }
  // Requests refused together share one refused refresh; the first ends it. A
  // login that came in meanwhile isn't what was refused.
  if (outcome === 'refused' && getAccessToken() === refusedToken) {
    expireSession();
  }
}
