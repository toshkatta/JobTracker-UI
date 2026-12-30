import { useLocation } from '@tanstack/react-router';

import type { ScrollPosition } from '@/shared/page/scrollPosition.ts';

import type { ListSearch } from '../domain/listSearch.ts';

// Opening a card stores the list's view and position in the detail page's
// history entry. "Back to the list" copies the position to the new list entry.
declare module '@tanstack/react-router' {
  interface HistoryState {
    listSearch?: ListSearch;
    listPosition?: ScrollPosition;
  }
}

// The default view, with no position, when the page wasn't opened from the list.
export function useWayBackToList() {
  const { listSearch = {}, listPosition } = useLocation({
    select: ({ state }) => state,
  });
  return { search: listSearch, state: { listPosition } };
}
