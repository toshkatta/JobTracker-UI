// The module that owns the page's scrolling while modals are open. Modals can
// stack, so the page scrolls again only once the last one lets go.
let lockCount = 0;

// Returns the unlock. The scrollbar's space stays while the page is locked,
// so the layout doesn't shift.
export function lockPageScroll() {
  lockCount += 1;
  if (lockCount === 1) {
    const root = document.documentElement;
    const hasScrollbar = window.innerWidth > root.clientWidth;
    root.style.overflow = 'hidden';
    if (hasScrollbar) {
      root.style.scrollbarGutter = 'stable';
    }
  }
  let isUnlocked = false;
  return function unlockPageScroll() {
    if (isUnlocked) {
      return;
    }
    isUnlocked = true;
    lockCount -= 1;
    if (lockCount === 0) {
      document.documentElement.style.removeProperty('overflow');
      document.documentElement.style.removeProperty('scrollbar-gutter');
    }
  };
}
