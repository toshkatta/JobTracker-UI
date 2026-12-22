import { useId, type ReactNode } from 'react';

import { CircleAlert } from './icons.ts';
import { joinTokens } from './joinTokens.ts';

import styles from './Field.module.css';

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
  // Sits across from the label, such as how many characters are left.
  corner?: ReactNode;
  children: (control: FieldControlProps) => ReactNode;
};

// Hint and error are linked to the control, so screen readers read them too.
export function Field({
  id,
  label,
  hint,
  error,
  corner,
  children,
}: FieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const hasError = isShown(error);
  const hasHint = isShown(hint);
  const describedBy = joinTokens([hasError && errorId, hasHint && hintId]);

  return (
    <div className={styles.field}>
      <div className={styles.top}>
        <label htmlFor={controlId} className={styles.label}>
          {label}
        </label>
        {corner}
      </div>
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

// React renders nothing for undefined, null and false.
function isShown(message: ReactNode) {
  return message !== undefined && message !== null && message !== false;
}
