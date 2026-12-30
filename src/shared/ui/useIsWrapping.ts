import { useEffect, useRef, useState } from 'react';

// Says whether a flex row's items need more than one line. Put `ref` on the row,
// and set its `data-stacked`, which stacks them, from `isWrapping`.
export function useIsWrapping() {
  const ref = useRef<HTMLDivElement>(null);
  const [isWrapping, setIsWrapping] = useState(false);

  useEffect(() => {
    const row = ref.current;
    if (row === null) {
      return;
    }
    // Observing also checks once at the start.
    const observer = new ResizeObserver(() => {
      setIsWrapping(doesRowWrap(row));
    });
    observer.observe(row);
    return () => {
      observer.disconnect();
    };
  }, []);

  return { ref, isWrapping };
}

// Stacked items each have a line of their own, so the row is measured unstacked,
// then put back before anything is painted.
export function doesRowWrap(row: HTMLElement): boolean {
  const isStacked = row.hasAttribute('data-stacked');
  row.toggleAttribute('data-stacked', false);
  const tops = [...row.children].map(
    (item) => item.getBoundingClientRect().top,
  );
  row.toggleAttribute('data-stacked', isStacked);
  return new Set(tops).size > 1;
}
