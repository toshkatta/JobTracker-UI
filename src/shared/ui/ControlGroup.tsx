import type { ReactNode } from 'react';

import { joinTokens } from './joinTokens.ts';

import styles from './ControlGroup.module.css';

type ControlGroupProps = {
  // A field, such as a select.
  field: ReactNode;
  // Buttons beside the field, lined up with its control rather than its label.
  actions?: ReactNode;
};

export function ControlGroup({ field, actions }: ControlGroupProps) {
  return (
    <div
      className={joinTokens([
        styles.group,
        actions !== undefined && styles.withActions,
      ])}
    >
      <div className={styles.field}>{field}</div>
      {actions}
    </div>
  );
}
