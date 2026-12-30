import {
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';

import {
  isRangeReversed,
  REVERSED_RANGE_ERROR,
  type EnteredDateTimeRange,
} from '@/shared/time/dateTimeRange.ts';
import {
  getEnteredDate,
  isUnreadable,
  type EnteredDateTime,
} from '@/shared/time/enteredDateTime.ts';

import { Button } from './Button.tsx';
import { ButtonRow } from './ButtonRow.tsx';
import { DateTimeField } from './DateTimeField.tsx';
import { RangeFieldset } from './RangeFieldset.tsx';
import { VisuallyHidden } from './VisuallyHidden.tsx';

import styles from './DateTimeRangeField.module.css';

type DateTimeRangeFieldProps<Preset extends string> = {
  // Names the two ends as a group.
  label: string;
  hint?: ReactNode;
  // Each under its own end. The field shows the error of a reversed range, or
  // of text that can't be read, by itself.
  errors?: { from?: ReactNode; to?: ReactNode };
  value: EnteredDateTimeRange<Preset>;
  onChange: (value: EnteredDateTimeRange<Preset>) => void;
  onBlur?: () => void;
  name?: string;
  // A button is always named by its `text`. In a filters modal it shows its
  // `shortText` once the texts of any range there don't fit on one line.
  presets?: readonly { value: Preset; text: string; shortText: string }[];
  disabled?: boolean;
  ref?: Ref<{ focus: () => void }>;
};

// One value, so a `Controller` can spread its `field` here: a preset, or a
// start and an end that are each optional.
export function DateTimeRangeField<Preset extends string = never>({
  label,
  hint,
  errors,
  value,
  onChange,
  onBlur,
  name,
  presets = [],
  disabled,
  ref,
}: DateTimeRangeFieldProps<Preset>) {
  const { preset: pressedPreset, from, to } = value;
  const fromDate = getEnteredDate(from);
  const toDate = getEnteredDate(to);
  const fromRef = useRef<{ focus: () => void }>(null);
  const toRef = useRef<{ focus: () => void }>(null);
  // A form focuses a field for its first error. Only text that can't be read
  // is an error under "From".
  useImperativeHandle(ref, () => ({
    focus: () => (isUnreadable(from) ? fromRef : toRef).current?.focus(),
  }));

  // A half-typed date can already read as one, so the check waits for the rest.
  const [isEditing, setIsEditing] = useState(false);
  const reversedError =
    isRangeReversed({ from: fromDate, to: toDate }) && !isEditing
      ? REVERSED_RANGE_ERROR
      : undefined;

  function changeEnds(ends: { from: EnteredDateTime; to: EnteredDateTime }) {
    setIsEditing(true);
    onChange({ preset: null, ...ends });
  }

  function finishEditing() {
    setIsEditing(false);
  }

  function togglePreset(preset: Preset) {
    onChange({
      preset: preset === pressedPreset ? null : preset,
      from: null,
      to: null,
    });
  }

  return (
    <RangeFieldset
      label={label}
      hint={hint}
      presets={
        presets.length > 0 && (
          <ButtonRow>
            {presets.map((preset) => (
              <Button
                key={preset.value}
                className={styles.preset}
                aria-pressed={preset.value === pressedPreset}
                disabled={disabled}
                onClick={() => {
                  togglePreset(preset.value);
                }}
              >
                <VisuallyHidden>{preset.text}</VisuallyHidden>
                <span
                  aria-hidden
                  className={styles.presetText}
                  data-text={preset.text}
                  data-short-text={preset.shortText}
                />
              </Button>
            ))}
          </ButtonRow>
        )
      }
      disabled={disabled}
    >
      <DateTimeField
        ref={fromRef}
        label="From"
        name={name === undefined ? undefined : `${name}.from`}
        value={from}
        onChange={(changed) => {
          changeEnds({ from: changed, to });
        }}
        onBlur={onBlur}
        onFinishTyping={finishEditing}
        timeStepMinutes={TIME_STEP_MINUTES}
        range={{ end: 'from', otherEnd: toDate }}
        error={errors?.from}
        disabled={disabled}
      />
      <DateTimeField
        ref={toRef}
        label="To"
        name={name === undefined ? undefined : `${name}.to`}
        value={to}
        onChange={(changed) => {
          changeEnds({ from, to: changed });
        }}
        onBlur={onBlur}
        onFinishTyping={finishEditing}
        timeStepMinutes={TIME_STEP_MINUTES}
        range={{ end: 'to', otherEnd: fromDate }}
        error={errors?.to ?? reversedError}
        disabled={disabled}
      />
    </RangeFieldset>
  );
}

const TIME_STEP_MINUTES = 60;
