import { useState, type ReactNode } from 'react';

import { joinTokens } from './joinTokens.ts';

import styles from './IconSwap.module.css';

type IconSwapProps = {
  // Tells one icon from the next.
  name: string;
  children: ReactNode;
};

// Fades and scales an icon in as it replaces another, but not the first one.
export function IconSwap({ name, children }: IconSwapProps) {
  const [swap, setSwap] = useState({ name, count: 0 });
  if (swap.name !== name) {
    setSwap({ name, count: swap.count + 1 });
  }

  return (
    <span
      // A new element for each icon, so its animation starts over.
      key={swap.count}
      className={joinTokens([styles.icon, swap.count > 0 && styles.swappedIn])}
    >
      {children}
    </span>
  );
}
