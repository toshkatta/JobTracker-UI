import { Button } from '@/shared/ui/Button.tsx';
import { ControlGroup } from '@/shared/ui/ControlGroup.tsx';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  type Icon,
} from '@/shared/ui/icons.ts';
import { Select } from '@/shared/ui/Select.tsx';

import type { SortDirection, SortField } from '../domain/listSearch.ts';

const sortOptions = [
  { value: 'appliedOn', text: 'Applied On' },
  { value: 'company', text: 'Company' },
  { value: 'position', text: 'Position' },
  // The API sorts Statuses by code, A to Z, not in the order they happen in.
  { value: 'status', text: 'Status' },
  // The API puts salaries that aren't set last going up, and first going down.
  { value: 'salary', text: 'Salary' },
  { value: 'updatedAt', text: 'Last updated' },
] as const satisfies readonly { value: SortField; text: string }[];

// The button is named for what pressing it does; its icon shows the order now.
const directionToggles = {
  asc: { label: 'Sort descending', icon: ArrowUpNarrowWide, next: 'desc' },
  desc: { label: 'Sort ascending', icon: ArrowDownWideNarrow, next: 'asc' },
} as const satisfies Record<
  SortDirection,
  { label: string; icon: Icon; next: SortDirection }
>;

type SortControlProps = {
  sort: SortField;
  direction: SortDirection;
  onSortChange: (sort: SortField) => void;
  onDirectionChange: (direction: SortDirection) => void;
};

export function SortControl({
  sort,
  direction,
  onSortChange,
  onDirectionChange,
}: SortControlProps) {
  const toggle = directionToggles[direction];

  return (
    <ControlGroup
      field={
        <Select
          label="Sort by"
          options={sortOptions}
          value={sort}
          onChange={onSortChange}
        />
      }
      actions={
        <Button
          variant="ghost"
          icon={toggle.icon}
          label={toggle.label}
          onClick={() => {
            onDirectionChange(toggle.next);
          }}
        />
      }
    />
  );
}
