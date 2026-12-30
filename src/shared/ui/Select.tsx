import { Select as BaseSelect } from '@base-ui/react/select';
import { useState, type ReactNode, type Ref } from 'react';

import { Field, type FieldMessages } from './Field.tsx';
import { Check, ChevronDown } from './icons.ts';
import { joinTokens } from './joinTokens.ts';
import { usePopupPlacement } from './popupContainer.ts';
import { usePopupOnScreen } from './usePopupOnScreen.ts';

import fieldStyles from './Field.module.css';
import styles from './Select.module.css';

export type SelectOption<Value extends string> = {
  value: Value;
  text: string;
  // Shown beside the text, in the list and in the trigger, such as a badge.
  content?: ReactNode;
};

type SelectProps<Value extends string> = FieldMessages & {
  options: readonly SelectOption<Value>[];
  value: Value | null;
  onChange: (value: Value) => void;
  onBlur?: () => void;
  name?: string;
  // Shown muted in the trigger while nothing is chosen; never an option.
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  ref?: Ref<HTMLButtonElement>;
};

// --space-1: Base UI takes the gap between the trigger and its list in pixels.
const LIST_OFFSET_PX = 4;

// Closing for these reasons leaves the select, so it counts as a blur.
const LEAVING_REASONS: readonly string[] = ['outside-press', 'focus-out'];

// The props match React Hook Form's `field`, so a `Controller` can spread it.
export function Select<Value extends string>({
  label,
  hint,
  error,
  id,
  options,
  value,
  onChange,
  onBlur,
  name,
  placeholder,
  disabled,
  ref,
}: SelectProps<Value>) {
  const { container, positionMethod } = usePopupPlacement();
  const { isOnScreen, reportOpenChange, reportOpenChangeComplete } =
    usePopupOnScreen();
  // Focus moves into the open list, so only a blur while it's closed leaves the
  // select; otherwise opening it would mark the form field touched.
  const [isOpen, setIsOpen] = useState(false);
  const isClosing = isOnScreen && !isOpen;

  return (
    <Field id={id} label={label} hint={hint} error={error}>
      {(control) => (
        <BaseSelect.Root
          id={control.id}
          name={name}
          value={value}
          onValueChange={(next) => {
            // The list keeps the focus while it closes, so a key could still pick.
            if (next !== null && !isClosing) {
              onChange(next);
            }
          }}
          onOpenChange={(isOpening, { reason }) => {
            setIsOpen(isOpening);
            reportOpenChange(isOpening);
            if (!isOpening && LEAVING_REASONS.includes(reason)) {
              onBlur?.();
            }
          }}
          onOpenChangeComplete={reportOpenChangeComplete}
          disabled={disabled}
        >
          <BaseSelect.Trigger
            {...control}
            ref={ref}
            onKeyDown={(event) => {
              // An Enter still held once the list has gone would open it again.
              if (event.key === 'Enter' && event.repeat) {
                event.preventDefault();
              }
            }}
            onBlur={() => {
              if (!isOpen) {
                onBlur?.();
              }
            }}
            className={joinTokens([fieldStyles.control, styles.trigger])}
          >
            <BaseSelect.Value
              className={styles.value}
              placeholder={placeholder}
            >
              {(chosen: Value | null) => {
                const option = options.find(
                  (candidate) => candidate.value === chosen,
                );
                return option === undefined ? (
                  placeholder
                ) : (
                  <OptionLabel option={option} />
                );
              }}
            </BaseSelect.Value>
            <ChevronDown aria-hidden className={styles.chevron} />
          </BaseSelect.Trigger>
          <BaseSelect.Portal container={container}>
            <BaseSelect.Positioner
              positionMethod={positionMethod}
              alignItemWithTrigger={false}
              side="bottom"
              align="start"
              sideOffset={LIST_OFFSET_PX}
            >
              <BaseSelect.Popup className={styles.popup}>
                <BaseSelect.List className={styles.list}>
                  {options.map((option) => (
                    <BaseSelect.Item
                      key={option.value}
                      value={option.value}
                      label={option.text}
                      className={styles.option}
                    >
                      <BaseSelect.ItemText className={styles.optionLabel}>
                        <OptionLabel option={option} />
                      </BaseSelect.ItemText>
                      <BaseSelect.ItemIndicator className={styles.check}>
                        <Check aria-hidden />
                      </BaseSelect.ItemIndicator>
                    </BaseSelect.Item>
                  ))}
                </BaseSelect.List>
              </BaseSelect.Popup>
            </BaseSelect.Positioner>
          </BaseSelect.Portal>
        </BaseSelect.Root>
      )}
    </Field>
  );
}

function OptionLabel<Value extends string>({
  option,
}: {
  option: SelectOption<Value>;
}) {
  return (
    <>
      <span className={styles.text}>{option.text}</span>
      {option.content}
    </>
  );
}
