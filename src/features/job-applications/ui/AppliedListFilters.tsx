import type { RefObject } from 'react';

import {
  AppliedFilters,
  type AppliedFilterGroup,
} from '@/shared/ui/AppliedFilters.tsx';

import { describeAppliedOn } from '../domain/appliedOnFilter.ts';
import { describeLastUpdated } from '../domain/lastUpdatedFilter.ts';
import { toStatusBadge, type ListView } from '../domain/listSearch.ts';
import { ANY_SALARY, describeSalaryRange } from '../domain/salaryFilter.ts';
import { ANY_TIME } from '../domain/timeRangeFilter.ts';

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
    toLastUpdatedGroup({ view, onChange }),
    toSalaryGroup({ view, onChange }),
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
  return toRangeGroup({
    name: 'Applied On',
    label: describeAppliedOn(appliedOn),
    onRemove: () => {
      onChange({ appliedOn: ANY_TIME });
    },
  });
}

function toRangeGroup({
  name,
  label,
  onRemove,
}: {
  name: string;
  // `undefined` when the range isn't set.
  label: string | undefined;
  onRemove: () => void;
}): AppliedFilterGroup {
  return {
    name,
    pills: label === undefined ? [] : [{ label, tone: 'neutral', onRemove }],
  };
}

function toLastUpdatedGroup({
  view: { lastUpdated },
  onChange,
}: GroupOptions): AppliedFilterGroup {
  return toRangeGroup({
    name: 'Last Updated',
    label: describeLastUpdated(lastUpdated),
    onRemove: () => {
      onChange({ lastUpdated: ANY_TIME });
    },
  });
}

function toSalaryGroup({
  view: { salary },
  onChange,
}: GroupOptions): AppliedFilterGroup {
  return toRangeGroup({
    name: 'Salary',
    label: describeSalaryRange(salary),
    onRemove: () => {
      onChange({ salary: ANY_SALARY });
    },
  });
}
