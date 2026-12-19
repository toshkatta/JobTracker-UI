import { useId, useRef, type RefObject } from 'react';

import { Badge, type BadgeTone } from './Badge.tsx';
import { Button } from './Button.tsx';
import { X, type Icon } from './icons.ts';
import { toViewTransitionName } from './viewTransition.ts';

import styles from './AppliedFilters.module.css';

export type AppliedFilterPill = {
  // Unique in its group: its text, and the name of its remove button.
  label: string;
  tone: BadgeTone;
  icon?: Icon;
  onRemove: () => void;
};

export type AppliedFilterGroup = {
  // What is filtered, as its control is labelled.
  name: string;
  pills: readonly AppliedFilterPill[];
};

type AppliedFiltersProps = {
  // In the toolbar's order, each group's pills in the order they are offered.
  groups: readonly AppliedFilterGroup[];
  onClear: () => void;
  // Where focus goes when removing the last pill closes the line, such as the
  // filter's control.
  focusTargetWhenEmpty: RefObject<HTMLElement | null>;
};

// A line under the controls naming each filter in force, so choosing one adds
// a line rather than moving the controls. Its parts animate in a view transition.
export function AppliedFilters({
  groups,
  onClear,
  focusTargetWhenEmpty,
}: AppliedFiltersProps) {
  const lineId = useId();
  const removeButtons = useRef(new Map<string, HTMLButtonElement>());
  const pillKeys = groups.flatMap((group) =>
    group.pills.map((pill) => toPillKey({ group, pill })),
  );

  // Focus moves before the pill goes, so it never falls back to the page.
  function removePill({
    group,
    pill,
  }: {
    group: AppliedFilterGroup;
    pill: AppliedFilterPill;
  }) {
    const index = pillKeys.indexOf(toPillKey({ group, pill }));
    const neighbourKey = pillKeys[index + 1] ?? pillKeys[index - 1];
    const neighbour =
      neighbourKey === undefined
        ? focusTargetWhenEmpty.current
        : removeButtons.current.get(neighbourKey);
    neighbour?.focus();
    pill.onRemove();
  }

  return (
    <section
      aria-label="Applied filters"
      className={styles.line}
      style={{ viewTransitionName: toViewTransitionName([lineId]) }}
    >
      <ul className={styles.groups}>
        {groups.map((group) => (
          <li key={group.name} className={styles.group}>
            <span className={styles.groupName}>{group.name}:</span>
            <ul className={styles.pills}>
              {group.pills.map((pill) => {
                const key = toPillKey({ group, pill });
                return (
                  <li
                    key={pill.label}
                    className={styles.pill}
                    style={{
                      viewTransitionName: toViewTransitionName([
                        lineId,
                        group.name,
                        pill.label,
                      ]),
                    }}
                  >
                    <Badge
                      tone={pill.tone}
                      icon={pill.icon}
                      label={pill.label}
                      action={
                        <Button
                          ref={(button) => {
                            if (button !== null) {
                              removeButtons.current.set(key, button);
                            }
                            return () => {
                              removeButtons.current.delete(key);
                            };
                          }}
                          variant="ghost"
                          icon={X}
                          label={`Remove ${pill.label}`}
                          className={styles.remove}
                          onClick={() => {
                            removePill({ group, pill });
                          }}
                        />
                      }
                    />
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
      <span
        className={styles.clear}
        style={{ viewTransitionName: toViewTransitionName([lineId, 'clear']) }}
      >
        <Button variant="ghost" icon={X} onClick={onClear}>
          Clear filters
        </Button>
      </span>
    </section>
  );
}

// A pill's place in the line: the same label can show in two groups.
function toPillKey({
  group,
  pill,
}: {
  group: AppliedFilterGroup;
  pill: AppliedFilterPill;
}) {
  return JSON.stringify([group.name, pill.label]);
}
