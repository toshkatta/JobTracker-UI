import { useLocation, useNavigate, useRouter } from '@tanstack/react-router';

import {
  toListSearch,
  type ListDialog,
  type ListView,
} from '../domain/listSearch.ts';

// Marks the history entry a modal pushed when it opened over the list.
declare module '@tanstack/react-router' {
  interface HistoryState {
    isListDialogPushed?: boolean;
  }
}

// Opening a modal pushes a history entry, so back closes it. Closing it any
// other way goes back too, or, after a reload, takes it out of the URL.
export function useListDialog(view: ListView) {
  const navigate = useNavigate();
  const router = useRouter();
  const isDialogPushed = useLocation({
    select: ({ state }) => state.isListDialogPushed ?? false,
  });

  function openDialog(dialog: ListDialog) {
    void navigate({
      to: '/',
      search: { ...toListSearch(view), dialog },
      state: { isListDialogPushed: true },
    });
  }

  function closeDialog() {
    if (isDialogPushed) {
      router.history.back();
      return;
    }
    void navigate({ to: '/', search: toListSearch(view), replace: true });
  }

  return { openDialog, closeDialog };
}
