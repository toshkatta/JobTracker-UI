import { zodResolver } from '@hookform/resolvers/zod';
import {
  Controller,
  useForm,
  type FieldErrors,
  type UseFormRegister,
} from 'react-hook-form';
import { z } from 'zod';

import { Checkbox } from '@/shared/ui/Checkbox.tsx';
import { DateTimeRangeField } from '@/shared/ui/DateTimeRangeField.tsx';
import { FiltersModal } from '@/shared/ui/FiltersModal.tsx';
import { RangeFieldset } from '@/shared/ui/RangeFieldset.tsx';
import { useOpenCount } from '@/shared/ui/useOpenCount.ts';

import {
  APPLIED_ON_PRESETS,
  appliedOnPresetNames,
  appliedOnPresetShortNames,
  appliedOnRangeSchema,
} from '../domain/appliedOnFilter.ts';
import {
  LAST_UPDATED_PRESETS,
  lastUpdatedPresetNames,
  lastUpdatedPresetShortNames,
  lastUpdatedRangeSchema,
} from '../domain/lastUpdatedFilter.ts';
import type { ListView } from '../domain/listSearch.ts';
import {
  ANY_SALARY,
  salaryRangeSchema,
  toSalaryRangeFormValues,
} from '../domain/salaryFilter.ts';
import { ANY_TIME } from '../domain/timeRangeFilter.ts';
import { SalaryField } from './SalaryField.tsx';
import { useOnHistoryMove } from './useOnHistoryMove.ts';

const moreFiltersSchema = z.object({
  appliedOn: appliedOnRangeSchema,
  lastUpdated: lastUpdatedRangeSchema,
  salary: salaryRangeSchema,
  hasImportantNote: z.boolean(),
});

type MoreFilters = z.infer<typeof moreFiltersSchema>;

type MoreFiltersFormValues = z.input<typeof moreFiltersSchema>;

const NO_MORE_FILTERS: MoreFiltersFormValues = {
  appliedOn: ANY_TIME,
  lastUpdated: ANY_TIME,
  salary: toSalaryRangeFormValues(ANY_SALARY),
  hasImportantNote: false,
};

const appliedOnPresets = APPLIED_ON_PRESETS.map((preset) => ({
  value: preset,
  text: appliedOnPresetNames[preset],
  shortText: appliedOnPresetShortNames[preset],
}));

const lastUpdatedPresets = LAST_UPDATED_PRESETS.map((preset) => ({
  value: preset,
  text: lastUpdatedPresetNames[preset],
  shortText: lastUpdatedPresetShortNames[preset],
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
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(moreFiltersSchema),
    defaultValues: {
      appliedOn: view.appliedOn,
      lastUpdated: view.lastUpdated,
      salary: toSalaryRangeFormValues(view.salary),
      hasImportantNote: view.hasImportantNote,
    },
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
            errors={{
              from: errors.appliedOn?.from?.message,
              to: errors.appliedOn?.to?.message,
            }}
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
            errors={{
              from: errors.lastUpdated?.from?.message,
              to: errors.lastUpdated?.to?.message,
            }}
          />
        )}
      />
      <SalaryRangeFields register={register} errors={errors.salary} />
      <Controller
        control={control}
        name="hasImportantNote"
        render={({ field: { value, ...field } }) => (
          <Checkbox {...field} checked={value} label="Has an important note" />
        )}
      />
    </FiltersModal>
  );
}

// A component of its own, so its fields register after the ranges above it: a
// failed Apply focuses the first invalid field in the order they registered.
function SalaryRangeFields({
  register,
  errors,
}: {
  register: UseFormRegister<MoreFiltersFormValues>;
  errors: FieldErrors<MoreFiltersFormValues>['salary'];
}) {
  return (
    <RangeFieldset
      label="Salary"
      hint="Job applications without a salary are left out once either is set."
    >
      <SalaryField
        // Changing the minimum rechecks the maximum, which shows the error
        // when the two are reversed.
        {...register('salary.min', { deps: 'salary.max' })}
        label="Minimum"
        error={errors?.min?.message}
      />
      <SalaryField
        {...register('salary.max')}
        label="Maximum"
        error={errors?.max?.message}
      />
    </RangeFieldset>
  );
}
