import { useRef, useState } from 'react';

import {
  AppliedFilters,
  type AppliedFilterGroup,
} from '@/shared/ui/AppliedFilters.tsx';
import type { BadgeTone } from '@/shared/ui/Badge.tsx';
import { Button } from '@/shared/ui/Button.tsx';
import { Card } from '@/shared/ui/Card.tsx';
import { Checkbox } from '@/shared/ui/Checkbox.tsx';
import { ControlGroup } from '@/shared/ui/ControlGroup.tsx';
import { FilteredContent } from '@/shared/ui/FilteredContent.tsx';
import { Info, Plus, X } from '@/shared/ui/icons.ts';
import { MultiSelect } from '@/shared/ui/MultiSelect.tsx';
import { Select, type SelectOption } from '@/shared/ui/Select.tsx';
import { Toolbar } from '@/shared/ui/Toolbar.tsx';
import { changeWithViewTransition } from '@/shared/ui/viewTransition.ts';

import styles from './StyleGuidePage.module.css';

const COLOURS = [
  { value: 'blue', text: 'Blue' },
  { value: 'violet', text: 'Violet' },
  { value: 'orange', text: 'Orange' },
  { value: 'olive', text: 'Olive' },
  { value: 'red', text: 'Red' },
  { value: 'neutral', text: 'Neutral' },
] as const satisfies readonly SelectOption<BadgeTone>[];

const SIZES = [
  { value: 'small', text: 'Small' },
  { value: 'medium', text: 'Medium' },
  { value: 'large', text: 'Large' },
] as const satisfies readonly SelectOption<string>[];

type Size = (typeof SIZES)[number]['value'];

// Three filters as a list page has them, changed in a view transition as the
// router's filter changes are, so the line's motion can be seen here.
export function AppliedFiltersDemo() {
  const colourFilterRef = useRef<HTMLButtonElement>(null);
  const [colours, setColours] = useState<readonly BadgeTone[]>([
    'violet',
    'orange',
    'olive',
  ]);
  const [size, setSize] = useState<Size | null>('medium');
  const [isOnSale, setIsOnSale] = useState(false);
  const chosenColours = COLOURS.filter((colour) =>
    colours.includes(colour.value),
  );
  const missingColour = COLOURS.find(
    (colour) => !colours.includes(colour.value),
  );
  const middleColour = chosenColours[Math.floor(chosenColours.length / 2)];
  const chosenSize = SIZES.find((option) => option.value === size);

  function showColours(next: readonly BadgeTone[]) {
    changeWithViewTransition(() => {
      setColours(
        COLOURS.filter((colour) => next.includes(colour.value)).map(
          (colour) => colour.value,
        ),
      );
    });
  }

  function showSize(next: Size | null) {
    changeWithViewTransition(() => {
      setSize(next);
    });
  }

  function showOnSale(shouldBeOnSale: boolean) {
    changeWithViewTransition(() => {
      setIsOnSale(shouldBeOnSale);
    });
  }

  const groups: AppliedFilterGroup[] = [
    ...(chosenColours.length > 0
      ? [
          {
            name: 'Colour',
            pills: chosenColours.map((colour) => ({
              label: colour.text,
              tone: colour.value,
              icon: Info,
              onRemove: () => {
                showColours(colours.filter((value) => value !== colour.value));
              },
            })),
          },
        ]
      : []),
    ...(chosenSize !== undefined
      ? [
          {
            name: 'Size',
            pills: [
              {
                label: chosenSize.text,
                tone: 'neutral' as const,
                onRemove: () => {
                  showSize(null);
                },
              },
            ],
          },
        ]
      : []),
    ...(isOnSale
      ? [
          {
            pills: [
              {
                label: 'On sale',
                tone: 'neutral' as const,
                onRemove: () => {
                  showOnSale(false);
                },
              },
            ],
          },
        ]
      : []),
  ];

  return (
    <section className={styles.section} aria-labelledby="applied-filters">
      <h3 id="applied-filters">Applied filters line</h3>
      <p className={styles.label}>
        A line under the controls with a pill for each value in force, grouped
        by filter in the toolbar's order and ending with the action that clears
        them. A yes/no filter's pill has no group name. Each change here
        animates as a filter change on a list does.
      </p>
      <Toolbar>
        <ControlGroup
          field={
            <MultiSelect
              ref={colourFilterRef}
              label="Colour"
              options={COLOURS}
              value={colours}
              onChange={showColours}
              placeholder="All colours"
              describeCount={(count) => `${count} colours`}
            />
          }
        />
        <ControlGroup
          field={
            <Select
              label="Size"
              options={SIZES}
              value={size}
              onChange={showSize}
              placeholder="All sizes"
            />
          }
        />
      </Toolbar>
      <div className={styles.row}>
        <Button
          icon={Plus}
          disabled={missingColour === undefined}
          onClick={() => {
            if (missingColour !== undefined) {
              showColours([...colours, missingColour.value]);
            }
          }}
        >
          Add a colour
        </Button>
        <Button
          icon={X}
          disabled={middleColour === undefined}
          onClick={() => {
            showColours(
              colours.filter((value) => value !== middleColour?.value),
            );
          }}
        >
          Remove the middle colour
        </Button>
        <Checkbox
          label="On sale"
          checked={isOnSale}
          onChange={(event) => {
            showOnSale(event.target.checked);
          }}
        />
      </div>
      {groups.length > 0 && (
        <AppliedFilters
          groups={groups}
          onClear={() => {
            changeWithViewTransition(() => {
              setColours([]);
              setSize(null);
              setIsOnSale(false);
            });
          }}
          focusTargetWhenEmpty={colourFilterRef}
        />
      )}
      <FilteredContent>
        <Card>
          <p>
            The content under the line slides as the line opens, closes and
            wraps.
          </p>
        </Card>
      </FilteredContent>
    </section>
  );
}
