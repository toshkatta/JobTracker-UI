import type { RouterHistory } from '@tanstack/react-router';

import { isReloadedPage } from '@/shared/page/isReloadedPage.ts';

declare module '@tanstack/react-router' {
  interface HistoryState {
    // From register to login, never in the URL, which others may see.
    carriedEmail?: string;
  }
}

// Takes the email out of the history entry on screen. Call it before leaving
// login: the entry left behind can't be changed.
export function forgetCarriedEmail(history: RouterHistory) {
  const { href, state } = history.location;
  if (!('carriedEmail' in state)) {
    return;
  }
  const { carriedEmail: _forgotten, ...otherState } = state;
  history.replace(href, otherState, { ignoreBlocker: true });
  // The browser history batches changes: without this, a navigation right
  // after would drop the replace.
  history.flush();
}

// Somebody may have logged in since the visitor left, so only a reload keeps
// the email. Call it before the first page loads.
export function forgetCarriedEmailOnReturn(history: RouterHistory) {
  if (!isReloadedPage()) {
    forgetCarriedEmail(history);
  }
  history.subscribe(({ action }) => {
    const isReturn = action.type !== 'PUSH' && action.type !== 'REPLACE';
    if (isReturn) {
      forgetCarriedEmail(history);
    }
  });
}
