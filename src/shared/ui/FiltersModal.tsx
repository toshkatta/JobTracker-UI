import type { FormEventHandler, ReactNode } from 'react';

import { Button } from './Button.tsx';
import { FormModal } from './FormModal.tsx';

import styles from './FiltersModal.module.css';

type FiltersModalProps = {
  isOpen: boolean;
  onRequestClose: () => void;
  // Empties the draft's fields; it applies nothing.
  onClear: () => void;
  // Validates the draft, then applies it.
  onSubmit: FormEventHandler<HTMLFormElement>;
  // The filters' fields, stacked with a line between them.
  children: ReactNode;
};

// Holds a draft of filters, not data, so it reports no unsaved changes and
// closes without asking.
export function FiltersModal({
  isOpen,
  onRequestClose,
  onClear,
  onSubmit,
  children,
}: FiltersModalProps) {
  return (
    <FormModal
      isOpen={isOpen}
      title="Filters"
      onRequestClose={onRequestClose}
      onSubmit={onSubmit}
      submitLabel="Apply"
      startAction={
        <Button variant="ghost" onClick={onClear}>
          Clear
        </Button>
      }
      isSubmitting={false}
      hasUnsavedChanges={false}
    >
      <div className={styles.filters}>{children}</div>
    </FormModal>
  );
}
