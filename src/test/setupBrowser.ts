// The app's global styles, before the components' as in main.tsx, so components
// look in tests as they do in the app.
import '@fontsource-variable/inter';
import '@/app/styles/tokens.css';
import '@/app/styles/reset.css';
import '@/app/styles/base.css';

import { afterEach, beforeAll, expect } from 'vitest';
import { cleanup } from 'vitest-browser-react';

import { resetSession } from '@/features/auth/api/session.ts';
import { dismissAllToasts } from '@/shared/ui/notify.ts';

import { waitForViewTransition } from './animations.ts';
import { allowHeldAnswers } from './holdsAnswer.ts';
import { closeOtherTabs } from './otherTab.ts';
import {
  forgetRenderedRoutes,
  isAnyRenderedRouteFetching,
} from './renderedRoutes.ts';
import { worker } from './worker.ts';

// Only API requests are faked; the app's modules come from the test server.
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
      // MSW's error strategy answers with a 500, which a test could still pass
      // with; the check after each test is what fails it.
      unhandledApiRequests.push(`${request.method} ${request.url}`);
      defaults.error();
    },
  });
});

// MSW types an unhandled frame's data loosely; an HTTP frame has the request.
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
  // An answer a failed test still holds would keep the check below waiting.
  allowHeldAnswers();
  // A request still in flight would reach MSW after its handlers are reset, and
  // fail the next test instead.
  await expect.poll(isAnyRenderedRouteFetching).toBe(false);
  forgetRenderedRoutes();
  // The next test's filter change would cut this one's short.
  await waitForViewTransition();
  // vitest-browser-react unmounts only before the next test; a route still
  // loading would ask the API after its handlers are gone.
  await cleanup();
  // Test files share one page: nothing a test stored may reach the next test.
  localStorage.clear();
  // The session lives in module memory, which every test shares.
  resetSession();
  // Resetting it releases saves waiting for a login check, which can raise a
  // toast.
  await new Promise((resolve) => setTimeout(resolve));
  // The toasts are shared too, open or held.
  dismissAllToasts();
  worker.resetHandlers();
  const unhandled = unhandledApiRequests.splice(0);
  if (unhandled.length > 0) {
    throw new Error(
      `The test made API requests no MSW handler matches:\n${unhandled.join('\n')}`,
    );
  }
});
