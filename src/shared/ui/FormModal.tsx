import type { FormEventHandler, ReactNode, RefObject } from 'react';

import { Button } from './Button.tsx';
import { ErrorMessage } from './ErrorMessage.tsx';
import { Form } from './Form.tsx';
import { Modal } from './Modal.tsx';
import { ModalActions } from './ModalActions.tsx';
import { useUnsavedChangesGuard } from './useUnsavedChangesGuard.ts';

import styles from './FormModal.module.css';

type FormModalProps = {
  isOpen: boolean;
  title: string;
  // Escape, Close and Cancel only ask, and nothing closes while saving.
  onRequestClose: () => void;
  onClosed?: () => void;
  // As in Modal: for a form whose opener can go while it is open.
  focusTargetWithoutOpener?: RefObject<HTMLElement | null>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  submitLabel: string;
  // Sits apart from Cancel and the submit, such as a filter form's Clear.
  startAction?: ReactNode;
  // Restyles Cancel and the submit, such as to fit another button beside them.
  actionClassName?: string;
  isSubmitting: boolean;
  // The values differ from the ones the form opened with: leaving asks first.
  hasUnsavedChanges: boolean;
  // A failure that belongs to no one field.
  formError?: string;
  children: ReactNode;
};

// A modal holding a form. Unless the window is very short, only the fields
// scroll, so the error above them and the buttons below stay in view.
export function FormModal({
  isOpen,
  title,
  onRequestClose,
  onClosed,
  focusTargetWithoutOpener,
  onSubmit,
  submitLabel,
  startAction,
  actionClassName,
  isSubmitting,
  hasUnsavedChanges,
  formError,
  children,
}: FormModalProps) {
  const { requestClose } = useUnsavedChangesGuard({
    isOpen,
    hasUnsavedChanges,
    isSubmitting,
    close: onRequestClose,
  });

  return (
    <Modal
      isOpen={isOpen}
      title={title}
      onRequestClose={() => void requestClose()}
      onClosed={onClosed}
      focusTargetWithoutOpener={focusTargetWithoutOpener}
      hasForm
    >
      <Form onSubmit={onSubmit} className={styles.form}>
        {formError !== undefined && (
          <div className={styles.error}>
            <ErrorMessage>{formError}</ErrorMessage>
          </div>
        )}
        <div className={styles.scroller}>
          <div className={styles.fields}>{children}</div>
        </div>
        <div className={styles.actions}>
          <ModalActions startAction={startAction}>
            <Button
              className={actionClassName}
              onClick={() => void requestClose()}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              className={actionClassName}
              isLoading={isSubmitting}
            >
              {submitLabel}
            </Button>
          </ModalActions>
        </div>
      </Form>
    </Modal>
  );
}
