import { useState, type AnimationEvent, type ReactNode } from 'react';

import { joinTokens } from './joinTokens.ts';
import {
  finishAnimation,
  toStillEntries,
  updateEntries,
  type StackEntry,
  type StackItem,
} from './stackEntries.ts';

import styles from './CardStack.module.css';

type CardStackProps = {
  label: string;
  items: StackItem[];
  // Shown in place of the list when there are no items.
  emptyState?: ReactNode;
};

const EMPTY_STATE_KEY = 'empty-state';

// Cards added or removed later unfold and fold away, and the rest of the page
// moves along; those there from the start don't animate.
export function CardStack({ label, items, emptyState }: CardStackProps) {
  const shownItems =
    items.length === 0 && emptyState !== undefined
      ? [{ key: EMPTY_STATE_KEY, content: emptyState }]
      : items;
  const [entries, setEntries] = useState(() => toStillEntries(shownItems));
  const [seenItems, setSeenItems] = useState(items);
  if (items !== seenItems) {
    setSeenItems(items);
    setEntries(updateEntries({ entries, items: shownItems }));
  }
  const emptyEntry = entries.find(({ key }) => key === EMPTY_STATE_KEY);
  const cardEntries = entries.filter(({ key }) => key !== EMPTY_STATE_KEY);

  function getEntryProps({ key, phase }: StackEntry) {
    return {
      className: joinTokens([styles.entry, phase !== 'still' && styles[phase]]),
      // On its way out: nothing in it can be pressed or found.
      inert: phase === 'leaving',
      'aria-hidden': phase === 'leaving' || undefined,
      onAnimationEnd: ({ target, currentTarget }: AnimationEvent) => {
        // Something inside a card can end an animation of its own.
        if (target === currentTarget) {
          setEntries((current) => finishAnimation({ entries: current, key }));
        }
      },
    };
  }

  return (
    <div>
      {emptyEntry !== undefined && (
        <div {...getEntryProps(emptyEntry)}>
          <div className={styles.content}>{emptyEntry.content}</div>
        </div>
      )}
      {cardEntries.length > 0 && (
        <ul aria-label={label} className={styles.stack}>
          {cardEntries.map((entry) => (
            <li key={entry.key} {...getEntryProps(entry)}>
              <div className={styles.content}>{entry.content}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
