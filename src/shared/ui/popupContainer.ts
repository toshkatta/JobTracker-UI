import { createContext, useContext } from 'react';

// An open modal provides its <dialog>: anything outside its top layer sits
// behind it and is inert (ADR 0004).
export const PopupContainerContext = createContext<HTMLElement | null>(null);

export function usePopupContainer() {
  return useContext(PopupContainerContext) ?? document.body;
}
