import { useEffect, useEffectEvent, useRef } from 'react';

import { waitForAnimations } from './waitForAnimations.ts';

// Calls back once the element given the returned ref has finished animating
// into its phase, unless the phase changes first.
export function usePhaseEnd<ElementType extends Element>({
  phase,
  onEnd,
}: {
  phase: 'still' | 'entering' | 'leaving' | 'gone';
  onEnd: () => void;
}) {
  const ref = useRef<ElementType>(null);
  const endPhase = useEffectEvent(onEnd);

  useEffect(() => {
    if (ref.current === null || phase === 'still' || phase === 'gone') {
      return;
    }
    let isCurrent = true;
    void waitForAnimations(ref.current).then(() => {
      if (isCurrent) {
        endPhase();
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [phase]);

  return ref;
}
