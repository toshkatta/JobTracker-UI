import {
  useImperativeHandle,
  useRef,
  type KeyboardEvent,
  type Ref,
} from 'react';
import DatePicker from 'react-datepicker';

import {
  DATE_TIME_FORMAT,
  parseDateTime,
  roundDownToMinute,
  TIME_FORMAT,
} from '@/shared/time/instants.ts';

import { Field, type FieldMessages } from './Field.tsx';

import fieldStyles from './Field.module.css';

import 'react-datepicker/dist/react-datepicker.css';

import styles from './DateTimeField.module.css';

const DEFAULT_TIME_STEP_MINUTES = 15;

// On closing, the picker focuses the field from a timer but blurs it on the
// next frame: a late frame would take the focus away, so it never blurs.
class FocusKeepingDatePicker extends DatePicker {
  override deferBlur = () => {};
}

type DateTimeFieldProps = FieldMessages & {
  // null while empty, or while what was typed can't be read as a date.
  value: Date | null;
  onChange: (value: Date | null) => void;
  onBlur?: () => void;
  name?: string;
  // Days after today and times later than now can't be picked; a typed one is
  // left to the form's own validation.
  canBeLaterThanNow?: boolean;
  // The step of the time list; any minute can still be typed.
  timeStepMinutes?: number;
  // Which end of a range this is. An end before the start can't be picked; a
  // typed one is left to the form's own validation.
  rangeEnd?: { end: 'from' | 'to'; from: Date | null; to: Date | null };
  disabled?: boolean;
  id?: string;
  ref?: Ref<{ focus: () => void }>;
};

// In the viewer's time zone, picked or typed. A `Controller` can spread its
// `field` here. In a modal the calendar is fixed, so the dialog can't clip it.
export function DateTimeField({
  label,
  hint,
  error,
  id,
  value,
  onChange,
  onBlur,
  name,
  canBeLaterThanNow = true,
  timeStepMinutes = DEFAULT_TIME_STEP_MINUTES,
  rangeEnd,
  disabled,
  ref,
}: DateTimeFieldProps) {
  const pickerRef = useRef<FocusKeepingDatePicker>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => ({
    focus: () => wrapperRef.current?.querySelector('input')?.focus(),
  }));

  const earliest = rangeEnd?.end === 'to' ? rangeEnd.from : null;

  function canPickTime(time: Date) {
    return (
      (earliest === null || time >= earliest) &&
      (canBeLaterThanNow || time.getTime() <= Date.now())
    );
  }

  // A picked day keeps the time the field had, or midnight, which on the
  // range's first day can be before its start. Typing reports a change event.
  function passDate(date: Date | null, event?: { type: string }) {
    if (date === null || event?.type === 'change') {
      onChange(date);
      return;
    }
    // The picker can leave the current seconds in a time picked first.
    const picked = roundDownToMinute(date);
    onChange(earliest !== null && picked < earliest ? earliest : picked);
  }

  // The picker drops a typed day it greys out, keeping the old value, so a
  // typed date reaches the form here and its validation names the problem.
  function passTypedDate(event?: { target: EventTarget | null }) {
    if (event?.target instanceof HTMLInputElement) {
      const typed = parseDateTime(event.target.value);
      if (typed !== undefined) {
        onChange(typed);
      }
    }
  }

  // The calendar opens on a click or ↓, never on focus, so Enter in the closed
  // field submits the form instead of opening it.
  function openOnArrowDown(event: KeyboardEvent<HTMLElement>) {
    const picker = pickerRef.current;
    if (event.key === 'ArrowDown' && picker && !picker.isCalendarOpen()) {
      event.preventDefault();
      picker.setOpen(true);
    }
  }

  return (
    <Field id={id} label={label} hint={hint} error={error}>
      {(control) => (
        <div ref={wrapperRef}>
          <FocusKeepingDatePicker
            ref={pickerRef}
            id={control.id}
            name={name}
            ariaDescribedBy={control['aria-describedby']}
            ariaInvalid={control['aria-invalid'] ? 'true' : undefined}
            className={fieldStyles.control}
            wrapperClassName={styles.wrapper}
            calendarClassName={styles.calendar}
            popperClassName={styles.popper}
            selected={value}
            onChange={passDate}
            onChangeRaw={passTypedDate}
            onBlur={onBlur}
            onKeyDown={openOnArrowDown}
            dateFormat={DATE_TIME_FORMAT}
            showTimeSelect
            timeFormat={TIME_FORMAT}
            timeIntervals={timeStepMinutes}
            timeCaption="Time"
            maxDate={canBeLaterThanNow ? undefined : new Date()}
            minDate={earliest ?? undefined}
            filterTime={canPickTime}
            selectsStart={rangeEnd?.end === 'from'}
            selectsEnd={rangeEnd?.end === 'to'}
            startDate={rangeEnd?.from}
            endDate={rangeEnd?.to}
            disabled={disabled}
            preventOpenOnFocus
            popperPlacement="bottom-start"
            showPopperArrow={false}
            popperProps={{ strategy: 'fixed' }}
            autoComplete="off"
          />
        </div>
      )}
    </Field>
  );
}
