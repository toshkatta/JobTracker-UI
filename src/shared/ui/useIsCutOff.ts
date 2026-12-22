import { useEffect, useRef, useState } from 'react';

// Put `ref` on the text's element; `isCutOff` says whether the text is too wide
// for it, checked again whenever the element's width or the text changes.
export function useIsCutOff({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [isCutOff, setIsCutOff] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (element === null) {
      return;
    }
    // Observing also checks once at the start.
    const observer = new ResizeObserver(() => {
      setIsCutOff(element.scrollWidth > element.clientWidth);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [text]);

  return { ref, isCutOff };
}
