import {
  useImperativeHandle,
  useRef,
  type KeyboardEvent,
  type Ref,
} from 'react';
import DatePicker from 'react-datepicker';

import {
  DATE_TIME_FORMAT,
  parseTypedDateTime,
  roundDownToMinute,
  TIME_FORMAT,
} from '@/shared/time/instants.ts';

import { Field, type FieldMessages } from './Field.tsx';
import { Calendar } from './icons.ts';
import { joinTokens } from './joinTokens.ts';

import fieldStyles from './Field.module.css';
import textFieldStyles from './TextField.module.css';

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
  // Which end of a range this is. A moment past the other end can't be picked;
  // a typed one is left to the range field and the form to refuse.
  range?: { end: 'from' | 'to'; otherEnd: Date | null };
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
  range,
  disabled,
  ref,
}: DateTimeFieldProps) {
  const pickerRef = useRef<FocusKeepingDatePicker>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => ({
    focus: () => wrapperRef.current?.querySelector('input')?.focus(),
  }));

  const earliest = range?.end === 'to' ? range.otherEnd : null;
  const latest = range?.end === 'from' ? range.otherEnd : null;

  function canPickTime(time: Date) {
    return (
      (earliest === null || time >= earliest) &&
      (latest === null || time <= latest) &&
      (canBeLaterThanNow || time.getTime() <= Date.now())
    );
  }

  // A typed date is passed on as it is, for the form's validation to check.
  function passChange(date: Date | null, event?: { type: string }) {
    const isTyped = event?.type === 'change';
    onChange(date === null || isTyped ? date : adjustPickedDate(date));
  }

  // A picked day keeps the time the field had, or midnight, which on the day
  // of the range's other end can be on the wrong side of it.
  function adjustPickedDate(date: Date) {
    // A time picked in an empty field has the clock's milliseconds, which
    // would make ends that look equal differ.
    const picked = roundDownToMinute(date);
    if (earliest !== null && picked < earliest) {
      return earliest;
    }
    return latest !== null && picked > latest ? latest : picked;
  }

  // The picker drops a typed day it greys out, keeping the old value, so a
  // typed date reaches the form here and its validation names the problem.
  function passTypedDate(event?: { type: string; target: EventTarget | null }) {
    // Enter that picks a day is reported here too, with nothing typed.
    if (event?.type === 'change' && event.target instanceof HTMLInputElement) {
      const typed = parseTypedDateTime(event.target.value);
      if (typed !== undefined) {
        onChange(typed);
      }
    }
  }

  // The calendar opens on a click or ↓, never on focus, so Enter in the closed
  // field submits the form instead of opening it.
  function openOrCloseByKey(event: KeyboardEvent<HTMLElement>) {
    const picker = pickerRef.current;
    if (event.key === 'ArrowDown' && picker && !picker.isCalendarOpen()) {
      event.preventDefault();
      picker.setOpen(true);
    }
    // Keys pressed in the calendar come here too. The picker handles Enter
    // there: a picked day leaves the calendar open for a time.
    const isInField = event.target instanceof HTMLInputElement;
    // On Enter the picker blurs the field, which would undo a close made now,
    // and leaves the calendar open when nothing was typed.
    if (event.key === 'Enter' && isInField && picker?.isCalendarOpen()) {
      queueMicrotask(() => {
        picker.setOpen(false);
        picker.sendFocusBackToInput();
      });
    }
  }

  // Caught before the picker sees it: it would fill in the day it highlights,
  // which nobody chose.
  function closeEmptyOnEnter(event: KeyboardEvent<HTMLElement>) {
    const picker = pickerRef.current;
    if (
      event.key === 'Enter' &&
      event.target instanceof HTMLInputElement &&
      event.target.value === '' &&
      picker?.isCalendarOpen()
    ) {
      event.preventDefault();
      event.stopPropagation();
      picker.setOpen(false, true);
    }
  }

  return (
    <Field id={id} label={label} hint={hint} error={error}>
      {(control) => (
        <div
          ref={wrapperRef}
          className={textFieldStyles.wrapper}
          onKeyDownCapture={closeEmptyOnEnter}
        >
          <FocusKeepingDatePicker
            ref={pickerRef}
            id={control.id}
            name={name}
            ariaDescribedBy={control['aria-describedby']}
            ariaInvalid={control['aria-invalid'] ? 'true' : undefined}
            className={joinTokens([
              fieldStyles.control,
              textFieldStyles.hasIcon,
            ])}
            wrapperClassName={styles.wrapper}
            calendarClassName={styles.calendar}
            popperClassName={styles.popper}
            selected={value}
            onChange={passChange}
            onChangeRaw={passTypedDate}
            onBlur={onBlur}
            onKeyDown={openOrCloseByKey}
            dateFormat={DATE_TIME_FORMAT}
            showTimeSelect
            timeFormat={TIME_FORMAT}
            timeIntervals={timeStepMinutes}
            timeCaption="Time"
            maxDate={canBeLaterThanNow ? (latest ?? undefined) : new Date()}
            minDate={earliest ?? undefined}
            // Without it, an empty end lists today's times, not those of the
            // day the other end is on.
            openToDate={
              value === null ? (range?.otherEnd ?? undefined) : undefined
            }
            filterTime={canPickTime}
            selectsStart={range?.end === 'from'}
            selectsEnd={range?.end === 'to'}
            startDate={range && (range.end === 'to' ? range.otherEnd : value)}
            endDate={range && (range.end === 'from' ? range.otherEnd : value)}
            disabled={disabled}
            preventOpenOnFocus
            popperPlacement="bottom-start"
            showPopperArrow={false}
            popperProps={{ strategy: 'fixed' }}
            autoComplete="off"
          />
          {/* After the picker, which would cover it. */}
          <Calendar aria-hidden className={textFieldStyles.icon} />
        </div>
      )}
    </Field>
  );
}
