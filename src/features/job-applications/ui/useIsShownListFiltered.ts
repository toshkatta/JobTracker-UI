import { useState } from 'react';

type ShownListOptions = {
  isFiltered: boolean;
  // Until the view's own answer arrives, the previous view's cards stay.
  hasAnswer: boolean;
};

// Whether the list on screen is filtered. While the next view loads, it is still
// the previous view's.
export function useIsShownListFiltered({
  isFiltered,
  hasAnswer,
}: ShownListOptions) {
  const [isLastAnswerFiltered, setIsLastAnswerFiltered] = useState(isFiltered);
  if (hasAnswer && isLastAnswerFiltered !== isFiltered) {
    setIsLastAnswerFiltered(isFiltered);
  }
  return hasAnswer ? isFiltered : isLastAnswerFiltered;
}
