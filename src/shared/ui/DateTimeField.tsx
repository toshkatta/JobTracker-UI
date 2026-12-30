import {
  useImperativeHandle,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type Ref,
} from 'react';
import DatePicker, { type DatePickerProps } from 'react-datepicker';

import {
  DATE_TIME_EXAMPLE,
  formatEnteredDateTime,
  getEnteredDate,
  isUnreadable,
  parseEnteredDateTime,
  UNREADABLE_DATE_ERROR,
  type EnteredDateTime,
} from '@/shared/time/enteredDateTime.ts';
import {
  getStartOfDay,
  roundDownToMinute,
  TIME_FORMAT,
} from '@/shared/time/instants.ts';

import { Field, type FieldMessages } from './Field.tsx';
import { Calendar } from './icons.ts';
import { joinTokens } from './joinTokens.ts';
import { runAfterPress } from './runAfterPress.ts';

import fieldStyles from './Field.module.css';
import textFieldStyles from './TextField.module.css';

import 'react-datepicker/dist/react-datepicker.css';

import styles from './DateTimeField.module.css';

const DEFAULT_TIME_STEP_MINUTES = 15;
const MONDAY = 1;

class KeyboardFriendlyDatePicker extends DatePicker {
  // On closing, the picker focuses the field from a timer but blurs it on the
  // next frame: a late frame would take the focus away, so it never blurs.
  override deferBlur = () => {};

  // While the field holds no date, ↓ still needs a day to move to: the one the
  // picker opens on.
  constructor(props: DatePickerProps) {
    super(props);
    const highlightDay = this.setPreSelection;
    this.setPreSelection = (date) => {
      highlightDay(date ?? this.getPreSelection());
    };
  }
}

type DateTimeFieldProps = FieldMessages & {
  value: EnteredDateTime;
  onChange: (value: EnteredDateTime) => void;
  // Once focus has left both the field and its calendar.
  onBlur?: () => void;
  // When `onBlur` is called, and on Enter in the field.
  onFinishTyping?: () => void;
  // For a field that can't stay empty. Text that can't be read shows it too,
  // and clearing that text keeps it.
  requiredError?: string;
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
  onFinishTyping,
  requiredError,
  name,
  canBeLaterThanNow = true,
  timeStepMinutes = DEFAULT_TIME_STEP_MINUTES,
  range,
  disabled,
  ref,
}: DateTimeFieldProps) {
  const pickerRef = useRef<KeyboardFriendlyDatePicker>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => ({
    focus: () => wrapperRef.current?.querySelector('input')?.focus(),
  }));
  // Kept while typing: a date that can be read would be rewritten at each key.
  const [typedText, setTypedText] = useState<string>();
  const [isEntryErrorDue, setIsEntryErrorDue] = useState(isUnreadable(value));

  const selected = getEnteredDate(value);
  const shownError = getShownError();
  const earliest = range?.end === 'to' ? range.otherEnd : null;
  const latest = range?.end === 'from' ? range.otherEnd : null;

  // A form that has been submitted once reports an error at every key, but one
  // about text that can't be read waits until the User has finished typing it.
  function getShownError() {
    if (isUnreadable(value)) {
      return isEntryErrorDue
        ? (error ?? requiredError ?? UNREADABLE_DATE_ERROR)
        : undefined;
    }
    return value === null && isEntryErrorDue ? (error ?? requiredError) : error;
  }

  function canPickTime(time: Date) {
    return (
      (earliest === null || time >= earliest) &&
      (latest === null || time <= latest) &&
      (canBeLaterThanNow || time.getTime() <= Date.now())
    );
  }

  // The picker passes an event for a day, none for a time.
  function pickDate(date: Date | null, dayEvent?: object) {
    if (date !== null) {
      setTypedText(undefined);
      // A day picked by keyboard in a field with no date comes with a time the
      // User never chose: the clock's, or the range's other end's.
      const isDayWithoutTime = dayEvent !== undefined && selected === null;
      onChange(adjustPickedDate(isDayWithoutTime ? getStartOfDay(date) : date));
    }
  }

  // A picked day keeps the time the field had, or midnight, which can be past
  // the range's other end, or later than now.
  function adjustPickedDate(date: Date) {
    // A time picked in an empty field has the clock's milliseconds, which
    // would make ends that look equal differ.
    const picked = roundDownToMinute(date);
    const now = roundDownToMinute(new Date());
    if (earliest !== null && picked < earliest) {
      return earliest;
    }
    if (latest !== null && picked > latest) {
      return latest;
    }
    return !canBeLaterThanNow && picked > now ? now : picked;
  }

  // The picker reads some text as another day, so it never sees what is typed.
  function enterTypedText(event?: {
    type: string;
    target: EventTarget | null;
    preventDefault: () => void;
  }) {
    // A picked day is reported here too, with nothing typed.
    if (
      event?.type !== 'change' ||
      !(event.target instanceof HTMLInputElement)
    ) {
      return;
    }
    event.preventDefault();
    const entered = parseEnteredDateTime(event.target.value);
    setTypedText(event.target.value);
    // An error already shown stays until the text can be read.
    setIsEntryErrorDue(selected === null && shownError !== undefined);
    onChange(entered);
    if (entered instanceof Date) {
      pickerRef.current?.setPreSelection(entered);
    }
  }

  function finishTyping() {
    runAfterPress(() => {
      setTypedText(undefined);
      if (isUnreadable(value)) {
        setIsEntryErrorDue(true);
      }
      onFinishTyping?.();
    });
  }

  function leave() {
    onBlur?.();
    finishTyping();
  }

  function leaveOnBlur({
    currentTarget,
    relatedTarget,
  }: FocusEvent<HTMLElement>) {
    if (!currentTarget.contains(relatedTarget)) {
      leave();
    }
  }

  // Only the field, a day or a time may take the focus when pressed. If another
  // part dropped it, Escape would close the modal, not the calendar.
  function keepFocusOnPress(event: MouseEvent<HTMLElement>) {
    const { currentTarget, target } = event;
    const focusable =
      target instanceof Element ? target.closest('input, [tabindex]') : null;
    if (!currentTarget.contains(focusable)) {
      event.preventDefault();
    }
  }

  function finishTypingOnEnter(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
      finishTyping();
    }
  }

  // The calendar never opens on focus, so Enter in the closed field submits. The
  // picker's own Enter would pick the highlighted day, and its Escape blurs.
  function openOrCloseByKey(event: KeyboardEvent<HTMLElement>) {
    const picker = pickerRef.current;
    if (picker === null || !(event.target instanceof HTMLInputElement)) {
      return;
    }
    const isOpen = picker.isCalendarOpen();
    const isOpening = event.key === 'ArrowDown' && !isOpen;
    const isClosing = isOpen && ['Enter', 'Escape'].includes(event.key);
    if (isOpening || isClosing) {
      event.preventDefault();
      event.stopPropagation();
      picker.setOpen(isOpening, true);
    }
  }

  return (
    <Field id={id} label={label} hint={hint} error={shownError}>
      {(control) => (
        <div
          ref={wrapperRef}
          className={textFieldStyles.wrapper}
          onKeyDownCapture={(event) => {
            finishTypingOnEnter(event);
            openOrCloseByKey(event);
          }}
          onBlur={leaveOnBlur}
          onMouseDownCapture={keepFocusOnPress}
        >
          <KeyboardFriendlyDatePicker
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
            value={typedText ?? formatEnteredDateTime(value)}
            selected={selected}
            onChange={pickDate}
            onChangeRaw={enterTypedText}
            calendarStartDay={MONDAY}
            showTimeSelect
            timeFormat={TIME_FORMAT}
            timeIntervals={timeStepMinutes}
            placeholderText={DATE_TIME_EXAMPLE}
            timeCaption="Time"
            maxDate={canBeLaterThanNow ? (latest ?? undefined) : new Date()}
            minDate={earliest ?? undefined}
            // Without it, an end with no date lists today's times, not those
            // of the day the other end is on.
            openToDate={
              selected === null ? (range?.otherEnd ?? undefined) : undefined
            }
            filterTime={canPickTime}
            selectsStart={range?.end === 'from'}
            selectsEnd={range?.end === 'to'}
            startDate={
              range && (range.end === 'to' ? range.otherEnd : selected)
            }
            endDate={
              range && (range.end === 'from' ? range.otherEnd : selected)
            }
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
