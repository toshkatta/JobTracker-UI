import { useId, type ReactNode } from 'react';

import styles from './RangeFieldset.module.css';

type RangeFieldsetProps = {
  // Names the two ends as a group.
  label: string;
  hint?: ReactNode;
  // Sits above the ends.
  presets?: ReactNode;
  disabled?: boolean;
  // The two ends, each a field.
  children: ReactNode;
};

export function RangeFieldset({
  label,
  hint,
  presets,
  disabled,
  children,
}: RangeFieldsetProps) {
  const hintId = useId();
  return (
    <fieldset
      className={styles.range}
      disabled={disabled}
      aria-describedby={hint === undefined ? undefined : hintId}
    >
      <legend className={styles.label}>{label}</legend>
      <div className={styles.content}>
        {presets}
        <div className={styles.ends}>{children}</div>
        {hint !== undefined && (
          <p id={hintId} className={styles.hint}>
            {hint}
          </p>
        )}
      </div>
    </fieldset>
  );
}
