import type { Ref } from 'react';

import { ControlGroup } from '@/shared/ui/ControlGroup.tsx';
import { Select } from '@/shared/ui/Select.tsx';

import {
  STATUS_SLUGS,
  toStatusName,
  type StatusSlug,
} from '../domain/listSearch.ts';

const statusOptions = STATUS_SLUGS.map((slug) => ({
  value: slug,
  text: toStatusName(slug),
}));

type StatusFilterProps = {
  // Every Status when not set.
  status: StatusSlug | undefined;
  onChange: (status: StatusSlug) => void;
  ref?: Ref<HTMLButtonElement>;
};

// Cleared from the applied-filters line, so choosing one moves no control.
export function StatusFilter({ status, onChange, ref }: StatusFilterProps) {
  return (
    <ControlGroup
      field={
        <Select
          label="Status"
          options={statusOptions}
          value={status ?? null}
          onChange={onChange}
          placeholder="All statuses"
          ref={ref}
        />
      }
    />
  );
}
