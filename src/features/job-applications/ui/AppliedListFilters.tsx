import type { RefObject } from 'react';

import {
  AppliedFilters,
  type AppliedFilterGroup,
} from '@/shared/ui/AppliedFilters.tsx';

import {
  ANY_APPLIED_ON,
  describeAppliedOn,
} from '../domain/appliedOnFilter.ts';
import { toStatusBadge, type ListView } from '../domain/listSearch.ts';

type ChangeFilters = (filters: Partial<ListView>) => void;

type AppliedListFiltersProps = {
  view: ListView;
  onChange: ChangeFilters;
  onClear: () => void;
  // Removing the last pill moves focus to the control it was set with.
  statusFilterRef: RefObject<HTMLElement | null>;
  moreFiltersRef: RefObject<HTMLElement | null>;
};

// The search has no pill: its own box shows it.
export function AppliedListFilters({
  view,
  onChange,
  onClear,
  statusFilterRef,
  moreFiltersRef,
}: AppliedListFiltersProps) {
  const groups = [
    toStatusGroup({ view, onChange }),
    toAppliedOnGroup({ view, onChange }),
  ].filter(({ pills }) => pills.length > 0);

  if (groups.length === 0) {
    return null;
  }
  return (
    <AppliedFilters
      groups={groups}
      onClear={onClear}
      focusTargetWhenEmpty={
        view.statuses.length > 0 ? statusFilterRef : moreFiltersRef
      }
    />
  );
}

type GroupOptions = { view: ListView; onChange: ChangeFilters };

function toStatusGroup({
  view: { statuses },
  onChange,
}: GroupOptions): AppliedFilterGroup {
  return {
    name: 'Status',
    pills: statuses.map((status) => ({
      ...toStatusBadge(status),
      onRemove: () => {
        onChange({ statuses: statuses.filter((chosen) => chosen !== status) });
      },
    })),
  };
}

function toAppliedOnGroup({
  view: { appliedOn },
  onChange,
}: GroupOptions): AppliedFilterGroup {
  const label = describeAppliedOn(appliedOn);
  return {
    name: 'Applied On',
    pills:
      label === undefined
        ? []
        : [
            {
              label,
              tone: 'neutral',
              onRemove: () => {
                onChange({ appliedOn: ANY_APPLIED_ON });
              },
            },
          ],
  };
}
