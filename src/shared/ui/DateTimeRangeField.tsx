import {
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';

import {
  isRangeReversed,
  REVERSED_RANGE_ERROR,
  type DateTimeRange,
} from '@/shared/time/dateTimeRange.ts';

import { Button } from './Button.tsx';
import { ButtonRow } from './ButtonRow.tsx';
import { DateTimeField } from './DateTimeField.tsx';
import { runAfterPress } from './runAfterPress.ts';

import styles from './DateTimeRangeField.module.css';

type DateTimeRangeFieldProps<Preset extends string> = {
  // Names the two ends as a group.
  label: string;
  hint?: ReactNode;
  // Shown under "To". The field shows a reversed range's error by itself.
  error?: ReactNode;
  value: DateTimeRange<Preset>;
  onChange: (value: DateTimeRange<Preset>) => void;
  onBlur?: () => void;
  name?: string;
  presets?: readonly { value: Preset; text: string }[];
  disabled?: boolean;
  ref?: Ref<{ focus: () => void }>;
};

// One value, so a `Controller` can spread its `field` here: a preset, or a
// start and an end that are each optional.
export function DateTimeRangeField<Preset extends string = never>({
  label,
  hint,
  error,
  value,
  onChange,
  onBlur,
  name,
  presets = [],
  disabled,
  ref,
}: DateTimeRangeFieldProps<Preset>) {
  const hintId = useId();
  const toRef = useRef<{ focus: () => void }>(null);
  // A form focuses a field for its error, which is always the end's.
  useImperativeHandle(ref, () => ({
    focus: () => toRef.current?.focus(),
  }));

  const { preset: pressedPreset, from, to } = value;
  // A half-typed date can already read as one, so the check waits for the rest.
  const [isEditing, setIsEditing] = useState(false);
  const reversedError =
    isRangeReversed(value) && !isEditing ? REVERSED_RANGE_ERROR : undefined;

  function changeEnds(ends: { from: Date | null; to: Date | null }) {
    setIsEditing(true);
    onChange({ preset: null, ...ends });
  }

  function finishEditing() {
    runAfterPress(() => {
      setIsEditing(false);
    });
  }

  function togglePreset(preset: Preset) {
    onChange({
      preset: preset === pressedPreset ? null : preset,
      from: null,
      to: null,
    });
  }

  return (
    <fieldset
      className={styles.range}
      disabled={disabled}
      aria-describedby={hint === undefined ? undefined : hintId}
    >
      <legend className={styles.label}>{label}</legend>
      <div className={styles.content}>
        {presets.length > 0 && (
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
                {preset.text}
              </Button>
            ))}
          </ButtonRow>
        )}
        <div className={styles.ends} onBlur={finishEditing}>
          <DateTimeField
            label="From"
            name={name === undefined ? undefined : `${name}.from`}
            value={from}
            onChange={(changed) => {
              changeEnds({ from: changed, to });
            }}
            onBlur={onBlur}
            timeStepMinutes={TIME_STEP_MINUTES}
            range={{ end: 'from', otherEnd: to }}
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
            timeStepMinutes={TIME_STEP_MINUTES}
            range={{ end: 'to', otherEnd: from }}
            error={error ?? reversedError}
            disabled={disabled}
          />
        </div>
        {hint !== undefined && (
          <p id={hintId} className={styles.hint}>
            {hint}
          </p>
        )}
      </div>
    </fieldset>
  );
}

const TIME_STEP_MINUTES = 60;
