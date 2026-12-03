import type { ComponentPropsWithRef } from 'react';

import fieldStyles from './Field.module.css';
import { Field, type FieldMessages } from './Field.tsx';
import styles from './Textarea.module.css';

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
          rows={4}
          {...textareaProps}
          {...control}
          className={[fieldStyles.control, styles.textarea, className]
            .filter(Boolean)
            .join(' ')}
        />
      )}
    </Field>
  );
}
