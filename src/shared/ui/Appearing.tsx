import { useState, type ReactNode } from 'react';

import { joinTokens } from './joinTokens.ts';

import styles from './Appearing.module.css';

type AppearingProps = {
  isShown: boolean;
  children: ReactNode;
};

type Phase = 'still' | 'entering' | 'leaving' | 'gone';

// Fades and scales its content in and out as it comes and goes. Content there
// from the start doesn't animate, so a page loads without motion.
export function Appearing({ isShown, children }: AppearingProps) {
  const [phase, setPhase] = useState<Phase>(isShown ? 'still' : 'gone');
  const [wasShown, setWasShown] = useState(isShown);
  if (isShown !== wasShown) {
    setWasShown(isShown);
    setPhase(isShown ? 'entering' : 'leaving');
  }
  if (phase === 'gone') {
    return null;
  }

  return (
    <span
      className={joinTokens([
        styles.content,
        phase === 'entering' && styles.entering,
        phase === 'leaving' && styles.leaving,
      ])}
      // What is on its way out no longer holds.
      aria-hidden={phase === 'leaving' || undefined}
      onAnimationEnd={({ target, currentTarget }) => {
        // Something inside can end an animation of its own.
        if (target === currentTarget) {
          setPhase(isShown ? 'still' : 'gone');
        }
      }}
    >
      {children}
    </span>
  );
}
