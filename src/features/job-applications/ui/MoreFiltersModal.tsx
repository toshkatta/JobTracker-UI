import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { DateTimeRangeField } from '@/shared/ui/DateTimeRangeField.tsx';
import { FiltersModal } from '@/shared/ui/FiltersModal.tsx';
import { useOpenCount } from '@/shared/ui/useOpenCount.ts';

import {
  APPLIED_ON_PRESETS,
  appliedOnPresetNames,
  appliedOnRangeSchema,
} from '../domain/appliedOnFilter.ts';
import {
  LAST_UPDATED_PRESETS,
  lastUpdatedPresetNames,
  lastUpdatedRangeSchema,
} from '../domain/lastUpdatedFilter.ts';
import type { ListView } from '../domain/listSearch.ts';
import { ANY_TIME } from '../domain/timeRangeFilter.ts';
import { useOnHistoryMove } from './useOnHistoryMove.ts';

const moreFiltersSchema = z.object({
  appliedOn: appliedOnRangeSchema,
  lastUpdated: lastUpdatedRangeSchema,
});

type MoreFilters = z.infer<typeof moreFiltersSchema>;

const NO_MORE_FILTERS: MoreFilters = {
  appliedOn: ANY_TIME,
  lastUpdated: ANY_TIME,
};

const appliedOnPresets = APPLIED_ON_PRESETS.map((preset) => ({
  value: preset,
  text: appliedOnPresetNames[preset],
}));

const lastUpdatedPresets = LAST_UPDATED_PRESETS.map((preset) => ({
  value: preset,
  text: lastUpdatedPresetNames[preset],
}));

type MoreFiltersModalProps = {
  isOpen: boolean;
  view: ListView;
  onApply: (filters: MoreFilters) => void;
  onRequestClose: () => void;
};

// It stays mounted while closed, so it can animate out, and each opening
// starts from the filters in force.
export function MoreFiltersModal(props: MoreFiltersModalProps) {
  const openCount = useOpenCount(props.isOpen);
  return <MoreFiltersForm key={openCount} {...props} />;
}

function MoreFiltersForm({
  isOpen,
  view,
  onApply,
  onRequestClose,
}: MoreFiltersModalProps) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(moreFiltersSchema),
    defaultValues: { appliedOn: view.appliedOn, lastUpdated: view.lastUpdated },
  });

  // Another view of the list keeps this form mounted, with the last view's draft.
  useOnHistoryMove({ isEnabled: isOpen, onMove: onRequestClose });

  return (
    <FiltersModal
      isOpen={isOpen}
      onRequestClose={onRequestClose}
      onClear={() => reset(NO_MORE_FILTERS)}
      onSubmit={handleSubmit(onApply)}
    >
      <Controller
        control={control}
        name="appliedOn"
        render={({ field }) => (
          <DateTimeRangeField
            {...field}
            label="Applied On"
            presets={appliedOnPresets}
            error={errors.appliedOn?.to?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="lastUpdated"
        render={({ field }) => (
          <DateTimeRangeField
            {...field}
            label="Last Updated"
            presets={lastUpdatedPresets}
            error={errors.lastUpdated?.to?.message}
          />
        )}
      />
    </FiltersModal>
  );
}
