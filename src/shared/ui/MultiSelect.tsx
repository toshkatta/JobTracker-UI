import { Popover } from '@base-ui/react/popover';
import { useState, type Ref } from 'react';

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
  // The applied choice; ticking only changes a draft until Apply.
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
  const [draft, setDraft] = useState<readonly Value[]>(value);
  const chosen = options.filter((option) => value.includes(option.value));

  // However it closes, the draft is thrown away: reopening starts afresh.
  function changeOpen(isOpening: boolean) {
    if (isOpening) {
      setDraft(value);
    }
    setIsOpen(isOpening);
    reportOpenChange(isOpening);
  }

  function toggle(optionValue: Value) {
    setDraft(
      draft.includes(optionValue)
        ? draft.filter((ticked) => ticked !== optionValue)
        : [...draft, optionValue],
    );
  }

  function apply() {
    onChange(
      options
        .filter((option) => draft.includes(option.value))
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
              <Popover.Popup aria-label={label} className={styles.popup}>
                <ul className={styles.options}>
                  {options.map((option) => (
                    <li key={option.value}>
                      <Checkbox
                        className={styles.option}
                        checked={draft.includes(option.value)}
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
                    onClick={() => {
                      setDraft([]);
                    }}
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
                    onClick={apply}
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
