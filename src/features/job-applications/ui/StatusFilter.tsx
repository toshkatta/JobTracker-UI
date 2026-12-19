import type { Ref } from 'react';

import { ControlGroup } from '@/shared/ui/ControlGroup.tsx';
import { MultiSelect } from '@/shared/ui/MultiSelect.tsx';
import { ToneIcon } from '@/shared/ui/ToneIcon.tsx';

import {
  STATUS_SLUGS,
  toStatusBadge,
  type StatusSlug,
} from '../domain/listSearch.ts';

const statusOptions = STATUS_SLUGS.map((slug) => {
  const { label, tone, icon } = toStatusBadge(slug);
  return {
    value: slug,
    text: label,
    content: <ToneIcon tone={tone} icon={icon} />,
  };
});

type StatusFilterProps = {
  // Every Status when empty.
  statuses: readonly StatusSlug[];
  // The chosen Statuses, in lifecycle order.
  onChange: (statuses: StatusSlug[]) => void;
  ref?: Ref<HTMLButtonElement>;
};

// The applied-filters line under the toolbar names and removes each chosen
// Status, so no button beside this field shifts the toolbar as they change.
export function StatusFilter({ statuses, onChange, ref }: StatusFilterProps) {
  return (
    <ControlGroup
      field={
        <MultiSelect
          label="Status"
          options={statusOptions}
          value={statuses}
          onChange={onChange}
          placeholder="All statuses"
          describeCount={(count) => `${count} statuses`}
          ref={ref}
        />
      }
    />
  );
}
