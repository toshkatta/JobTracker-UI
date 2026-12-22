import { useState } from 'react';

// Keys a form in a modal that stays mounted while closed, so each opening
// starts a new form.
export function useOpenCount(isOpen: boolean) {
  const [openCount, setOpenCount] = useState(0);
  const [isOpenLastRender, setIsOpenLastRender] = useState(false);
  if (isOpen !== isOpenLastRender) {
    setIsOpenLastRender(isOpen);
    if (isOpen) {
      setOpenCount(openCount + 1);
    }
  }
  return openCount;
}
