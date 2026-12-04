import { Select as BaseSelect } from '@base-ui/react/select';
import { useState, type ReactNode, type Ref } from 'react';

import fieldStyles from './Field.module.css';
import { Field, type FieldMessages } from './Field.tsx';
import { Check, ChevronDown } from './icons.ts';
import { joinTokens } from './joinTokens.ts';
import { usePopupContainer } from './popupContainer.ts';
import { scrollSelectedToTop } from './scrollSelectedToTop.ts';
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
  // Submits the value under this name, through a hidden input.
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
  const container = usePopupContainer();
  // Focus moves into the list while it is open, so the trigger's blur only
  // means leaving the select while the list is closed. Otherwise opening it
  // would mark a React Hook Form field touched before anything was picked.
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Field id={id} label={label} hint={hint} error={error}>
      {(control) => (
        <BaseSelect.Root
          id={control.id}
          name={name}
          value={value}
          onValueChange={(next) => {
            if (next !== null) {
              onChange(next);
            }
          }}
          onOpenChange={(isOpening, { reason }) => {
            setIsOpen(isOpening);
            if (!isOpening && LEAVING_REASONS.includes(reason)) {
              onBlur?.();
            }
          }}
          disabled={disabled}
        >
          <BaseSelect.Trigger
            {...control}
            ref={ref}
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
              alignItemWithTrigger={false}
              side="bottom"
              align="start"
              sideOffset={LIST_OFFSET_PX}
            >
              <BaseSelect.Popup className={styles.popup}>
                <BaseSelect.List
                  className={styles.list}
                  ref={scrollSelectedToTopOnOpen}
                >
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

// A stable ref callback, so the list scrolls once per opening, not on every
// render. It waits a frame, because Base UI scrolls the selected option into
// view (to the nearest edge) in the first one.
function scrollSelectedToTopOnOpen(list: HTMLElement | null) {
  if (list !== null) {
    requestAnimationFrame(() => scrollSelectedToTop(list));
  }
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
