import { useLocation } from '@tanstack/react-router';
import { useEffect, useEffectEvent, useState } from 'react';

import { changePageQuietly } from '@/shared/ui/useOnPageChange.ts';

import {
  FIRST_PAGE,
  toListSearch,
  toSearchText,
  type ListView,
} from '../domain/listSearch.ts';

// How long the User stops typing before the list searches on its own.
const TYPING_PAUSE_MS = 400;

type UseSearchDraftOptions = {
  view: ListView;
  // `shouldReplace` puts the view in place of the last one in the history.
  onSearch: (search: { view: ListView; shouldReplace: boolean }) => void;
};

// The search box's text, which runs ahead of the view's search while the User
// types. It searches after a pause, on Enter, or along with another change.
export function useSearchDraft({ view, onSearch }: UseSearchDraftOptions) {
  const viewKey = toViewKey(view);
  const [draft, setDraft] = useState(view.searchText);
  const [shownViewKey, setShownViewKey] = useState(viewKey);
  // The last view this page asked for. The draft stays when it arrives.
  const [ownViewKey, setOwnViewKey] = useState<string>();
  // One burst of typing is one step back, however often it pauses.
  const [hasTypingStep, setHasTypingStep] = useState(false);
  const [hasLeftBox, setHasLeftBox] = useState(false);
  // The list stays on screen while the next page loads, and a search sent then
  // would cancel opening that page.
  const isLeavingList = useLocation({
    select: ({ pathname }) => pathname !== '/',
  });
  const isOwnViewOnItsWay = ownViewKey !== undefined && ownViewKey !== viewKey;

  // A view from elsewhere, such as the back button, brings its own search.
  if (shownViewKey !== viewKey) {
    setShownViewKey(viewKey);
    if (ownViewKey !== viewKey) {
      setDraft(view.searchText);
      setOwnViewKey(undefined);
      setHasTypingStep(false);
    }
  }

  const searchAfterPause = useEffectEvent(() => {
    if (
      !isOwnViewOnItsWay &&
      changePageQuietly(() =>
        search({ text: draft, shouldReplace: hasTypingStep }),
      )
    ) {
      setHasTypingStep(true);
    }
  });

  useEffect(() => {
    if (isLeavingList) {
      return;
    }
    const timer = setTimeout(searchAfterPause, TYPING_PAUSE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [draft, isLeavingList]);

  // Text typed before the User left the box may still be waiting for its
  // search, so the burst ends once they type again.
  function changeDraft(text: string) {
    setDraft(text);
    if (hasLeftBox) {
      setHasLeftBox(false);
      setHasTypingStep(false);
    }
  }

  function applyDraft() {
    setDraft(toSearchText(draft));
    search({ text: draft, shouldReplace: hasTypingStep });
    setHasTypingStep(false);
  }

  function clearDraft() {
    setDraft('');
    search({ text: '', shouldReplace: false });
    setHasTypingStep(false);
  }

  function endBurstOnNextChange() {
    setHasLeftBox(true);
  }

  // Marks the returned view as asked for, so the draft stays when it arrives.
  // A new search starts at page 1: the old results' pages mean nothing for it.
  function addDraftToView(nextView: ListView): ListView {
    const searchText = toSearchText(draft);
    const viewWithDraft =
      searchText === view.searchText
        ? nextView
        : { ...nextView, searchText, page: FIRST_PAGE };
    setOwnViewKey(toViewKey(viewWithDraft));
    setHasTypingStep(false);
    return viewWithDraft;
  }

  // Returns whether it searched. An unchanged search does nothing, so the User
  // stays on their page.
  function search({
    text,
    shouldReplace,
  }: {
    text: string;
    shouldReplace: boolean;
  }) {
    const searchText = toSearchText(text);
    if (searchText === view.searchText) {
      return false;
    }
    const nextView = { ...view, searchText, page: FIRST_PAGE };
    setOwnViewKey(toViewKey(nextView));
    onSearch({ view: nextView, shouldReplace });
    return true;
  }

  return {
    draft,
    changeDraft,
    applyDraft,
    clearDraft,
    addDraftToView,
    endBurstOnNextChange,
  };
}

function toViewKey(view: ListView) {
  return JSON.stringify(toListSearch(view));
}
