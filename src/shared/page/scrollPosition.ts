// How far down the page was, fit for a history entry's state.
export type ScrollPosition = {
  top: number;
  // When the page it was read on loaded, which tells one page load from another.
  pageLoadedAt: number;
};

type ScrollBackOnceOptions = {
  position: ScrollPosition;
  // The history entry that holds the position.
  entryKey: string;
};

// The entries already scrolled back for. Going back or forward to one later is
// left to the browser, which knows where the User was by then.
const usedEntryKeys = new Set<string>();

export function getScrollPosition(): ScrollPosition {
  return { top: window.scrollY, pageLoadedAt: performance.timeOrigin };
}

// A history entry outlives a reload, but its position no longer counts.
export function scrollBackOnce({ position, entryKey }: ScrollBackOnceOptions) {
  const isFromThisPageLoad = position.pageLoadedAt === performance.timeOrigin;
  if (!isFromThisPageLoad || usedEntryKeys.has(entryKey)) {
    return;
  }
  usedEntryKeys.add(entryKey);
  window.scrollTo({ top: position.top });
}
