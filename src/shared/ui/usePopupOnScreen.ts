import { useEffect, useState } from 'react';

import { markPopupOnScreen } from './onScreen.ts';

// Counts a control's popup as on screen until its closing animation has ended.
// For Base UI's `onOpenChange` and `onOpenChangeComplete`.
export function usePopupOnScreen() {
  const [isOnScreen, setIsOnScreen] = useState(false);

  useEffect(() => (isOnScreen ? markPopupOnScreen() : undefined), [isOnScreen]);

  function reportOpenChange(isOpening: boolean) {
    if (isOpening) {
      setIsOnScreen(true);
    }
  }

  return {
    isOnScreen,
    reportOpenChange,
    reportOpenChangeComplete: setIsOnScreen,
  };
}
