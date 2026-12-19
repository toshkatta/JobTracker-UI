import type { ComponentPropsWithRef, KeyboardEvent } from 'react';

import { Field, type FieldMessages } from './Field.tsx';
import { joinTokens } from './joinTokens.ts';

import fieldStyles from './Field.module.css';
import styles from './Textarea.module.css';

// Room for a few lines before the textarea needs resizing.
const DEFAULT_ROWS = 4;

type TextareaProps = Omit<ComponentPropsWithRef<'textarea'>, 'children'> &
  FieldMessages;

export function Textarea({
  label,
  hint,
  error,
  id,
  className,
  onKeyDown,
  ...textareaProps
}: TextareaProps) {
  // Enter starts a new line here, so Ctrl/Cmd+Enter submits the form.
  function submitOnCtrlEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    onKeyDown?.(event);
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <Field id={id} label={label} hint={hint} error={error}>
      {(control) => (
        <textarea
          rows={DEFAULT_ROWS}
          {...textareaProps}
          {...control}
          onKeyDown={submitOnCtrlEnter}
          className={joinTokens([
            fieldStyles.control,
            styles.textarea,
            className,
          ])}
        />
      )}
    </Field>
  );
}
