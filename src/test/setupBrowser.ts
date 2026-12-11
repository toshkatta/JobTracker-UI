import { afterEach, beforeAll, expect } from 'vitest';
import { cleanup } from 'vitest-browser-react';

import { resetSession } from '@/features/auth/api/session.ts';
import { dismissAllToasts } from '@/shared/ui/notify.ts';

import { closeOtherTabs } from './otherTab.ts';
import {
  forgetRenderedRoutes,
  isAnyRenderedRouteFetching,
} from './renderRoute.tsx';
import { worker } from './worker.ts';

// The app's global styles, as main.tsx loads them, so components lay out in
// tests as they do in the app.
import '@fontsource-variable/inter';
import '@/app/styles/tokens.css';
import '@/app/styles/reset.css';
import '@/app/styles/base.css';

// Only API requests must be faked. Everything else the test browser fetches
// (the app's modules, styles and dependencies) comes from the test server.
const API_PATH_PREFIX = '/api/';

const unhandledApiRequests: string[] = [];

function isApiRequest(request: Request) {
  return new URL(request.url).pathname.startsWith(API_PATH_PREFIX);
}

beforeAll(async () => {
  await worker.start({
    quiet: true,
    onUnhandledFrame: ({ frame, defaults }) => {
      const request = requestOf(frame.data);
      if (request === undefined) {
        defaults.error();
        return;
      }
      if (!isApiRequest(request)) {
        return;
      }
      // MSW's error strategy keeps the request off the real backend (behind
      // the dev proxy) but answers it with a 500, which a test could still
      // pass with. The check after each test is what fails the test.
      unhandledApiRequests.push(`${request.method} ${request.url}`);
      defaults.error();
    },
  });
});

// MSW types an unhandled frame's data loosely; an HTTP frame carries the
// request.
function requestOf(frameData: unknown): Request | undefined {
  if (
    typeof frameData === 'object' &&
    frameData !== null &&
    'request' in frameData &&
    frameData.request instanceof Request
  ) {
    return frameData.request;
  }
  return undefined;
}

afterEach(async () => {
  // A lock a failed test still holds would keep its route waiting forever.
  closeOtherTabs();
  // A test isn't over until the requests its routes sent are answered. One
  // still in flight would reach MSW after its handlers are reset, and fail the
  // next test instead.
  await expect.poll(isAnyRenderedRouteFetching).toBe(false);
  forgetRenderedRoutes();
  // vitest-browser-react unmounts only before the next test. Unmounting now
  // stops a route that is still loading from asking the API after its
  // handlers are gone, which would fail the next test instead.
  await cleanup();
  // Every test file shares one page, so nothing a test stored (such as the
  // chosen theme) may reach the next test.
  localStorage.clear();
  // The session lives in module memory, which every test file's tests share
  // just as they share the page.
  resetSession();
  // So do the open toasts.
  dismissAllToasts();
  worker.resetHandlers();
  const unhandled = unhandledApiRequests.splice(0);
  if (unhandled.length > 0) {
    throw new Error(
      `The test made API requests no MSW handler matches:\n${unhandled.join('\n')}`,
    );
  }
});
