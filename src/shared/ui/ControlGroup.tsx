import type { ReactNode } from 'react';

import styles from './ControlGroup.module.css';

type ControlGroupProps = {
  // A field, such as a select.
  field: ReactNode;
  // Buttons beside the field, lined up with its control rather than its label.
  actions?: ReactNode;
};

export function ControlGroup({ field, actions }: ControlGroupProps) {
  return (
    <div className={styles.group}>
      <div className={styles.field}>{field}</div>
      {actions}
    </div>
  );
}
