import type { ReactNode } from 'react';

export type StackItem = { key: string; content: ReactNode };

export type StackEntry = StackItem & {
  phase: 'still' | 'entering' | 'leaving';
};

export function toStillEntries(items: StackItem[]): StackEntry[] {
  return items.map((item) => ({ ...item, phase: 'still' }));
}

// An item no longer there stays in its place, leaving, until it has animated out.
export function updateEntries({
  entries,
  items,
}: {
  entries: StackEntry[];
  items: StackItem[];
}): StackEntry[] {
  const keys = new Set(items.map(({ key }) => key));

  function getEntriesLeavingAfter(key: string | undefined) {
    const start = entries.findIndex((entry) => entry.key === key) + 1;
    const following = entries.slice(start);
    const end = following.findIndex((entry) => keys.has(entry.key));
    return following
      .slice(0, end === -1 ? undefined : end)
      .map((entry): StackEntry => ({ ...entry, phase: 'leaving' }));
  }

  return [
    ...getEntriesLeavingAfter(undefined),
    ...items.flatMap((item) => {
      const entry = entries.find(({ key }) => key === item.key);
      if (entry === undefined) {
        return [{ ...item, phase: 'entering' as const }];
      }
      const phase = entry.phase === 'leaving' ? 'entering' : entry.phase;
      return [{ ...item, phase }, ...getEntriesLeavingAfter(item.key)];
    }),
  ];
}

export function finishAnimation({
  entries,
  key,
}: {
  entries: StackEntry[];
  key: string;
}): StackEntry[] {
  return entries
    .filter((entry) => entry.key !== key || entry.phase !== 'leaving')
    .map((entry) => (entry.key === key ? { ...entry, phase: 'still' } : entry));
}
