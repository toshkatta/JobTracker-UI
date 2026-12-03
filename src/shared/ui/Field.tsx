import { useId, type ReactNode } from 'react';

import styles from './Field.module.css';
import { CircleAlert } from './icons.ts';
import { joinTokens } from './joinTokens.ts';

// What a field's control needs to be labelled and described.
export type FieldControlProps = {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
};

export type FieldMessages = {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
};

type FieldProps = FieldMessages & {
  id?: string;
  children: (control: FieldControlProps) => ReactNode;
};

// The frame every field shares: the label above the control, the hint and the
// error under it, linked to the control so screen readers read them with it.
export function Field({ id, label, hint, error, children }: FieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const hasError = isShown(error);
  const hasHint = isShown(hint);
  const describedBy = joinTokens([hasError && errorId, hasHint && hintId]);

  return (
    <div className={styles.field}>
      <label htmlFor={controlId} className={styles.label}>
        {label}
      </label>
      {children({
        id: controlId,
        'aria-describedby': describedBy === '' ? undefined : describedBy,
        'aria-invalid': hasError || undefined,
      })}
      {hasHint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {hasError && (
        <p id={errorId} className={styles.error}>
          <CircleAlert aria-hidden className={styles.errorIcon} />
          {error}
        </p>
      )}
    </div>
  );
}

// Whether React renders anything for a message: undefined, null and false
// render nothing.
function isShown(message: ReactNode) {
  return message !== undefined && message !== null && message !== false;
}
