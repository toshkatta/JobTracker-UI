import { useLocation } from '@tanstack/react-router';

import type { ListSearch } from '../domain/listSearch.ts';

// The list view a detail page was opened from rides in its history entry, so
// the way back restores it, after a reload too.
declare module '@tanstack/react-router' {
  interface HistoryState {
    listSearch?: ListSearch;
  }
}

// The default view when the page wasn't opened from the list.
export function useReturnListSearch(): ListSearch {
  return useLocation({ select: ({ state }) => state.listSearch ?? {} });
}
