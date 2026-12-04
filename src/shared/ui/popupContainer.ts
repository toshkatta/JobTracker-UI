import { createContext, useContext } from 'react';

// Where popups such as a select's list render. An open modal provides its
// <dialog>, because anything outside the dialog's top layer sits behind it and
// is inert (ADR 0004).
export const PopupContainerContext = createContext<HTMLElement | null>(null);

export function usePopupContainer() {
  return useContext(PopupContainerContext) ?? document.body;
}
