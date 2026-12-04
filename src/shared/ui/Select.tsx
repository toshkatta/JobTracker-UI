import { Select as BaseSelect } from '@base-ui/react/select';
import { useState, type ReactNode, type Ref } from 'react';

import fieldStyles from './Field.module.css';
import { Field, type FieldMessages } from './Field.tsx';
import { Check, ChevronDown } from './icons.ts';
import { joinTokens } from './joinTokens.ts';
import { usePopupContainer } from './popupContainer.ts';
import { revealOptions } from './revealOptions.ts';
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

// The gap between the trigger and its list.
const LIST_OFFSET_PX = 4;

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
  // While the list grows its options look plain; the highlight and the
  // selected option's colour fade in once it has, or at once on user input.
  const [isRevealing, setIsRevealing] = useState(false);
  const stopRevealing = () => setIsRevealing(false);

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
          onOpenChange={setIsRevealing}
          onOpenChangeComplete={stopRevealing}
          disabled={disabled}
        >
          <BaseSelect.Trigger
            {...control}
            ref={ref}
            onBlur={onBlur}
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
              <BaseSelect.Popup
                className={styles.popup}
                data-revealing={isRevealing || undefined}
                onKeyDown={stopRevealing}
                onPointerMove={stopRevealing}
              >
                <BaseSelect.List className={styles.list} ref={prepareReveal}>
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

// A stable ref callback, so the list is prepared once per opening, not on
// every render. It waits a frame for the positioner to settle the list's size.
function prepareReveal(list: HTMLElement | null) {
  if (list !== null) {
    requestAnimationFrame(() => revealOptions(list));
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
