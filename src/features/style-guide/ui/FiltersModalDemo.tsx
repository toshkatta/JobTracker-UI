import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { createDateTimeRangeSchema } from '@/shared/time/dateTimeRange.ts';
import { formatDateTime } from '@/shared/time/instants.ts';
import { Button } from '@/shared/ui/Button.tsx';
import { DateTimeRangeField } from '@/shared/ui/DateTimeRangeField.tsx';
import { FiltersModal } from '@/shared/ui/FiltersModal.tsx';
import { useOpenCount } from '@/shared/ui/useOpenCount.ts';

import styles from './StyleGuidePage.module.css';

const APPLIED_ON_PRESETS = [
  { value: 'last-7-days', text: 'Last 7 days', shortText: '7 days' },
  { value: 'last-30-days', text: 'Last 30 days', shortText: '30 days' },
  { value: 'last-3-months', text: 'Last 3 months', shortText: '3 months' },
] as const;

const LAST_UPDATED_PRESETS = [
  { value: 'over-1-week', text: 'Over a week ago', shortText: '> 1 week' },
  { value: 'over-1-month', text: 'Over a month ago', shortText: '> 1 month' },
] as const;

const filtersSchema = z.object({
  appliedOn: createDateTimeRangeSchema(
    APPLIED_ON_PRESETS.map(({ value }) => value),
  ),
  lastUpdated: createDateTimeRangeSchema(
    LAST_UPDATED_PRESETS.map(({ value }) => value),
  ),
});

type Filters = z.infer<typeof filtersSchema>;

const NO_FILTERS: Filters = {
  appliedOn: { preset: null, from: null, to: null },
  lastUpdated: { preset: null, from: null, to: null },
};

// Two ranges as a list's filters modal has them. What Apply hands over shows
// beside the button, so a test can see it.
export function FiltersModalDemo() {
  const [isOpen, setIsOpen] = useState(false);
  const [applied, setApplied] = useState<Filters>();
  const openCount = useOpenCount(isOpen);

  return (
    <section className={styles.section} aria-labelledby="filters-modal">
      <h3 id="filters-modal">Filters modal</h3>
      <div className={styles.row}>
        <Button onClick={() => setIsOpen(true)}>Open filters modal</Button>
      </div>
      {applied !== undefined && (
        <output className={styles.label}>
          Applied On {describeRange(applied.appliedOn)}; Last Updated{' '}
          {describeRange(applied.lastUpdated)}
        </output>
      )}
      <FiltersForm
        key={openCount}
        isOpen={isOpen}
        applied={applied ?? NO_FILTERS}
        onApply={(filters) => {
          setApplied(filters);
          setIsOpen(false);
        }}
        onRequestClose={() => setIsOpen(false)}
      />
    </section>
  );
}

function FiltersForm({
  isOpen,
  applied,
  onApply,
  onRequestClose,
}: {
  isOpen: boolean;
  applied: Filters;
  onApply: (filters: Filters) => void;
  onRequestClose: () => void;
}) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(filtersSchema),
    defaultValues: applied,
  });

  return (
    <FiltersModal
      isOpen={isOpen}
      onRequestClose={onRequestClose}
      onClear={() => reset(NO_FILTERS)}
      onSubmit={handleSubmit(onApply)}
    >
      <Controller
        control={control}
        name="appliedOn"
        render={({ field }) => (
          <DateTimeRangeField
            {...field}
            label="Applied On"
            presets={APPLIED_ON_PRESETS}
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
            presets={LAST_UPDATED_PRESETS}
            errors={{
              from: errors.lastUpdated?.from?.message,
              to: errors.lastUpdated?.to?.message,
            }}
          />
        )}
      />
    </FiltersModal>
  );
}

function describeRange({ preset, from, to }: Filters[keyof Filters]) {
  if (preset !== null) {
    return preset;
  }
  const ends = [
    from !== null && `from ${formatDateTime(from)}`,
    to !== null && `to ${formatDateTime(to)}`,
  ].filter((end) => end !== false);
  return ends.length === 0 ? 'any' : ends.join(' ');
}
