import { useLayoutEffect, useRef } from 'react';

// Keeps `--height-without-errors` on an element: how tall it would be with no
// error in it, for CSS to place it by.
export function useHeightWithoutErrors() {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null) {
      return;
    }
    // Observing also measures once at the start. In a layout effect, that is
    // before anything is painted.
    const observer = new ResizeObserver(() => {
      element.style.setProperty(
        '--height-without-errors',
        `${measureWithoutErrors(element)}px`,
      );
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  return ref;
}

// The errors are back before anything is painted.
function measureWithoutErrors(element: HTMLElement) {
  element.toggleAttribute('data-without-errors', true);
  const { height } = element.getBoundingClientRect();
  element.toggleAttribute('data-without-errors', false);
  return height;
}
