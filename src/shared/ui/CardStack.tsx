import { useState, type ReactNode } from 'react';

import { joinTokens } from './joinTokens.ts';
import {
  finishAnimation,
  toStillEntries,
  updateEntries,
  type StackEntry,
  type StackItem,
} from './stackEntries.ts';
import { usePhaseEnd } from './usePhaseEnd.ts';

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

  function finishEntry(key: string) {
    setEntries((current) => finishAnimation({ entries: current, key }));
  }

  return (
    <div>
      {emptyEntry !== undefined && (
        <Entry as="div" entry={emptyEntry} onFinished={finishEntry} />
      )}
      {cardEntries.length > 0 && (
        <ul aria-label={label} className={styles.stack}>
          {cardEntries.map((entry) => (
            <Entry
              key={entry.key}
              as="li"
              entry={entry}
              onFinished={finishEntry}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function Entry({
  as: Element,
  entry: { key, content, phase },
  onFinished,
}: {
  as: 'div' | 'li';
  entry: StackEntry;
  onFinished: (key: string) => void;
}) {
  const ref = usePhaseEnd<HTMLDivElement & HTMLLIElement>({
    phase,
    onEnd: () => onFinished(key),
  });

  return (
    <Element
      ref={ref}
      className={joinTokens([styles.entry, phase !== 'still' && styles[phase]])}
      // On its way out: nothing in it can be pressed. The tests' role queries
      // still find what is only inert.
      inert={phase === 'leaving'}
      aria-hidden={phase === 'leaving' || undefined}
    >
      <div className={styles.content}>{content}</div>
    </Element>
  );
}
