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
  TIME_FORMAT,
} from '@/shared/time/instants.ts';

import { Field, type FieldMessages } from './Field.tsx';

import fieldStyles from './Field.module.css';

import 'react-datepicker/dist/react-datepicker.css';

import styles from './DateTimeField.module.css';

const TIME_STEP_MINUTES = 15;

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
  disabled,
  ref,
}: DateTimeFieldProps) {
  const pickerRef = useRef<FocusKeepingDatePicker>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => ({
    focus: () => wrapperRef.current?.querySelector('input')?.focus(),
  }));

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
            onChange={onChange}
            onChangeRaw={passTypedDate}
            onBlur={onBlur}
            onKeyDown={openOnArrowDown}
            dateFormat={DATE_TIME_FORMAT}
            showTimeSelect
            timeFormat={TIME_FORMAT}
            timeIntervals={TIME_STEP_MINUTES}
            timeCaption="Time"
            maxDate={canBeLaterThanNow ? undefined : new Date()}
            filterTime={
              canBeLaterThanNow
                ? undefined
                : (time) => time.getTime() <= Date.now()
            }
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
