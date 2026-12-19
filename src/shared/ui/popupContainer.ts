import { createContext, useContext } from 'react';

// An open modal provides its <dialog>: anything outside its top layer sits
// behind it and is inert (ADR 0004).
export const PopupContainerContext = createContext<HTMLElement | null>(null);

type PopupPlacement = {
  container: HTMLElement;
  positionMethod: 'absolute' | 'fixed';
};

// Fixed inside a modal: the <dialog> scrolls and clips its content, which
// would scroll it sideways and squeeze the popup to fit inside it.
export function usePopupPlacement(): PopupPlacement {
  const modal = useContext(PopupContainerContext);
  return modal === null
    ? { container: document.body, positionMethod: 'absolute' }
    : { container: modal, positionMethod: 'fixed' };
}
