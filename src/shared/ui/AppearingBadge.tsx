import { useState, type ReactNode } from 'react';

import { joinTokens } from './joinTokens.ts';
import { usePhaseEnd } from './usePhaseEnd.ts';

import styles from './AppearingBadge.module.css';

type AppearingBadgeProps = {
  isShown: boolean;
  children: ReactNode;
};

type Phase = 'still' | 'entering' | 'leaving' | 'gone';

// Fades and scales a badge in and out; when it has a line of its own, what is
// below slides. A badge there from the start doesn't animate.
export function AppearingBadge({ isShown, children }: AppearingBadgeProps) {
  const [phase, setPhase] = useState<Phase>(isShown ? 'still' : 'gone');
  const [wasShown, setWasShown] = useState(isShown);
  if (isShown !== wasShown) {
    setWasShown(isShown);
    setPhase(isShown ? 'entering' : 'leaving');
  }
  const ref = usePhaseEnd<HTMLSpanElement>({
    phase,
    onEnd: () => setPhase(isShown ? 'still' : 'gone'),
  });
  if (phase === 'gone') {
    return null;
  }

  return (
    <span
      ref={ref}
      className={joinTokens([
        styles.content,
        phase === 'entering' && styles.entering,
        phase === 'leaving' && styles.leaving,
      ])}
      // What is on its way out no longer holds.
      aria-hidden={phase === 'leaving' || undefined}
    >
      {children}
    </span>
  );
}
