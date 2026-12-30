import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

type FocusAfterLoadingOptions = {
  buttonRef: RefObject<HTMLButtonElement | null>;
  isLoading: boolean;
};

// The browser takes the focus from a button that gets disabled. This gives it
// back once loading ends, unless something else has had it meanwhile.
export function useFocusAfterLoading({
  buttonRef,
  isLoading,
}: FocusAfterLoadingOptions) {
  const shouldReturnFocusRef = useRef(false);

  // A layout effect, as the browser takes the focus only after it has run.
  useLayoutEffect(() => {
    if (!isLoading || document.activeElement !== buttonRef.current) {
      return;
    }
    shouldReturnFocusRef.current = true;
    function forgetFocus() {
      shouldReturnFocusRef.current = false;
    }
    document.addEventListener('focusin', forgetFocus);
    return () => {
      document.removeEventListener('focusin', forgetFocus);
    };
  }, [buttonRef, isLoading]);

  // Not a layout effect: a modal closing in this render would still be open. Not
  // a timer either: the button's tooltip would be on again, and open.
  useEffect(() => {
    if (isLoading || !shouldReturnFocusRef.current) {
      return;
    }
    shouldReturnFocusRef.current = false;
    if (document.activeElement === document.body) {
      buttonRef.current?.focus({ preventScroll: true });
    }
  }, [buttonRef, isLoading]);
}
