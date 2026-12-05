import { setupWorker } from 'msw/browser';

import { refusesRefresh } from './logIn.ts';

// A fresh browser has no refresh cookie, so the app starts logged out unless a
// test's own handlers answer the start-up refresh.
export const worker = setupWorker(refusesRefresh);
