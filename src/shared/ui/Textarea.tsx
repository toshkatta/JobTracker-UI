import type { ComponentPropsWithRef } from 'react';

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
  ...textareaProps
}: TextareaProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      {(control) => (
        <textarea
          rows={DEFAULT_ROWS}
          {...textareaProps}
          {...control}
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
