import { useEffect, useRef } from 'react';

import { doesRowWrap } from './useIsWrapping.ts';

// Put the returned ref on an element that holds button rows. Once one row's full
// labels need a second line, `data-short-labels` on it shortens those of all.
export function useShortLabels() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const group = ref.current;
    if (group === null) {
      return;
    }
    // Set here rather than through state, which would draw a frame with the full
    // labels first.
    const observer = new ResizeObserver(() => {
      group.toggleAttribute('data-short-labels', false);
      const rows = [
        ...group.querySelectorAll<HTMLElement>('[data-button-row]'),
      ];
      group.toggleAttribute('data-short-labels', rows.some(doesRowWrap));
    });
    observer.observe(group);
    return () => {
      observer.disconnect();
    };
  }, []);

  return ref;
}
