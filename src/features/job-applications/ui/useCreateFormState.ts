import { useRef, useState } from 'react';

// Whether the "New job application" form is open: `isOpen` for a render, and
// `isOpenNow()` for code that has waited since its render.
export function useCreateFormState() {
  const [isOpen, setIsOpen] = useState(false);
  const isOpenRef = useRef(false);

  function changeIsOpen(isNextOpen: boolean) {
    isOpenRef.current = isNextOpen;
    setIsOpen(isNextOpen);
  }

  return {
    isOpen,
    isOpenNow: () => isOpenRef.current,
    open: () => changeIsOpen(true),
    close: () => changeIsOpen(false),
  };
}
