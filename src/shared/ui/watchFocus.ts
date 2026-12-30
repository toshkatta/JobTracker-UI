// For a caller that would move the focus later, unless the User has moved it.
export function watchFocus() {
  const focusedAtStart = document.activeElement;
  let hasMoved = false;
  function recordMove({ target }: FocusEvent) {
    // Coming back to the window focuses the same element again.
    if (target !== focusedAtStart) {
      hasMoved = true;
    }
  }
  document.addEventListener('focusin', recordMove);
  return {
    stop: () => {
      document.removeEventListener('focusin', recordMove);
      return { hasMoved };
    },
  };
}
