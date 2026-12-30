import { Popover } from '@base-ui/react/popover';
import { useRef, useState, type KeyboardEvent, type Ref } from 'react';

import { Button } from './Button.tsx';
import { Checkbox } from './Checkbox.tsx';
import { Field } from './Field.tsx';
import { ChevronDown } from './icons.ts';
import { joinTokens } from './joinTokens.ts';
import { usePopupPlacement } from './popupContainer.ts';
import type { SelectOption } from './Select.tsx';
import { usePopupOnScreen } from './usePopupOnScreen.ts';

import fieldStyles from './Field.module.css';
import styles from './MultiSelect.module.css';

type MultiSelectProps<Value extends string> = {
  label: string;
  options: readonly SelectOption<Value>[];
  // The applied choice; ticking only changes a draft until it is applied.
  value: readonly Value[];
  // The ticked values, in the options' order.
  onChange: (value: Value[]) => void;
  // What the trigger reads while nothing is chosen, such as "All statuses".
  placeholder: string;
  // What the trigger reads for several, such as "2 statuses".
  describeCount: (count: number) => string;
  id?: string;
  ref?: Ref<HTMLButtonElement>;
};

// --space-1: Base UI takes the gap between the trigger and its popup in pixels.
const POPUP_OFFSET_PX = 4;

const OPTION_KEYS = ['ArrowDown', 'ArrowUp', 'Enter'] as const;

export function MultiSelect<Value extends string>({
  label,
  options,
  value,
  onChange,
  placeholder,
  describeCount,
  id,
  ref,
}: MultiSelectProps<Value>) {
  const { container, positionMethod } = usePopupPlacement();
  const { reportOpenChange, reportOpenChangeComplete } = usePopupOnScreen();
  const [isOpen, setIsOpen] = useState(false);
  // Undefined until something is ticked, unticked or applied.
  const [draft, setDraft] = useState<readonly Value[]>();
  const checkboxes = useRef(new Map<Value, HTMLInputElement>());
  const ticked = draft ?? value;
  const chosen = options.filter((option) => value.includes(option.value));

  // However it closes, the draft is thrown away: reopening starts afresh.
  function changeOpen(isOpening: boolean) {
    if (isOpening) {
      setDraft(undefined);
    }
    setIsOpen(isOpening);
    reportOpenChange(isOpening);
  }

  function openWithKeys(event: KeyboardEvent<HTMLButtonElement>) {
    // The Enter that applied may still be held down, and would reopen the list.
    if (event.key === 'Enter' && event.repeat) {
      event.preventDefault();
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      // Base UI then opens it as it does for Enter and Space.
      event.currentTarget.click();
    }
  }

  function toggle(optionValue: Value) {
    setDraft(
      ticked.includes(optionValue)
        ? ticked.filter((tickedValue) => tickedValue !== optionValue)
        : [...ticked, optionValue],
    );
  }

  function clear() {
    if (ticked.length > 0) {
      setDraft([]);
    }
  }

  // A press on a part without focus of its own leaves the focus on the popup.
  function enterOptions(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowDown' && event.target === event.currentTarget) {
      event.preventDefault();
      focusOption(options[0]);
    }
  }

  function moveOrApply({
    event,
    option,
  }: {
    event: KeyboardEvent<HTMLInputElement>;
    option: SelectOption<Value>;
  }) {
    const index = options.indexOf(option);
    const actions = {
      ArrowDown: () => focusOption(options[index + 1]),
      ArrowUp: () => focusOption(options[index - 1]),
      Enter: () => {
        // The Enter that opened the list may still be held down.
        if (!event.repeat) {
          // With nothing changed yet, it picks the option, as in a select.
          apply(draft ?? [...value, option.value]);
        }
      },
    } satisfies Record<(typeof OPTION_KEYS)[number], () => void>;
    const key = OPTION_KEYS.find((optionKey) => optionKey === event.key);
    if (key !== undefined) {
      event.preventDefault();
      actions[key]();
    }
  }

  function focusOption(option: SelectOption<Value> | undefined) {
    if (option !== undefined) {
      checkboxes.current.get(option.value)?.focus();
    }
  }

  function apply(tickedValues: readonly Value[]) {
    // The list keeps the focus while it animates out, after Escape too.
    if (!isOpen) {
      return;
    }
    // Shows the option Enter picked as ticked while the list animates out.
    setDraft(tickedValues);
    onChange(
      options
        .filter((option) => tickedValues.includes(option.value))
        .map((option) => option.value),
    );
    setIsOpen(false);
  }

  // Modal, as the select is: the page behind can't be clicked while it's open,
  // so a click on its label closes it instead of reopening it.
  return (
    <Field id={id} label={label}>
      {(control) => (
        <Popover.Root
          modal
          open={isOpen}
          onOpenChange={changeOpen}
          onOpenChangeComplete={reportOpenChangeComplete}
        >
          <Popover.Trigger
            {...control}
            ref={ref}
            onKeyDown={openWithKeys}
            className={joinTokens([fieldStyles.control, styles.trigger])}
          >
            <span
              className={styles.value}
              data-placeholder={chosen.length === 0 || undefined}
            >
              <span className={styles.text}>
                {describeChoice({ chosen, placeholder, describeCount })}
              </span>
            </span>
            <ChevronDown aria-hidden className={styles.chevron} />
          </Popover.Trigger>
          <Popover.Portal container={container}>
            <Popover.Positioner
              positionMethod={positionMethod}
              side="bottom"
              align="start"
              sideOffset={POPUP_OFFSET_PX}
            >
              <Popover.Popup
                aria-label={label}
                onKeyDown={enterOptions}
                className={styles.popup}
              >
                <ul className={styles.options}>
                  {options.map((option) => (
                    <li key={option.value}>
                      <Checkbox
                        ref={(checkbox) => {
                          if (checkbox !== null) {
                            checkboxes.current.set(option.value, checkbox);
                          }
                          return () => {
                            checkboxes.current.delete(option.value);
                          };
                        }}
                        className={styles.option}
                        checked={ticked.includes(option.value)}
                        onKeyDown={(event) => {
                          moveOrApply({ event, option });
                        }}
                        onChange={() => {
                          toggle(option.value);
                        }}
                        label={
                          <>
                            {option.text}
                            {option.content}
                          </>
                        }
                      />
                    </li>
                  ))}
                </ul>
                <div className={styles.actions}>
                  <Button
                    variant="ghost"
                    className={joinTokens([styles.action, styles.clear])}
                    onClick={clear}
                  >
                    Clear
                  </Button>
                  <Button
                    className={styles.action}
                    onClick={() => {
                      setIsOpen(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    className={styles.action}
                    onClick={() => {
                      apply(ticked);
                    }}
                  >
                    Apply
                  </Button>
                </div>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      )}
    </Field>
  );
}

function describeChoice<Value extends string>({
  chosen,
  placeholder,
  describeCount,
}: {
  chosen: readonly SelectOption<Value>[];
  placeholder: string;
  describeCount: (count: number) => string;
}) {
  const [first] = chosen;
  if (first === undefined) {
    return placeholder;
  }
  return chosen.length === 1 ? first.text : describeCount(chosen.length);
}
