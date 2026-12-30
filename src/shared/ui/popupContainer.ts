import { createContext, useContext } from 'react';

// An open modal provides its <dialog>: anything outside its top layer sits
// behind it and is inert (ADR 0004).
export const PopupContainerContext = createContext<HTMLElement | null>(null);

type PopupPlacement = {
  container: HTMLElement;
  positionMethod: 'absolute' | 'fixed';
};

// Fixed inside a modal: the <dialog> clips what it holds, so a popup positioned
// inside it would be cut short or make it scroll sideways.
export function usePopupPlacement(): PopupPlacement {
  const modal = useContext(PopupContainerContext);
  return modal === null
    ? { container: document.body, positionMethod: 'absolute' }
    : { container: modal, positionMethod: 'fixed' };
}
