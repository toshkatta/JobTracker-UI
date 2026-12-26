import type { FormEventHandler, ReactNode, RefObject } from 'react';

import { Button } from './Button.tsx';
import { ErrorMessage } from './ErrorMessage.tsx';
import { Form } from './Form.tsx';
import { Modal } from './Modal.tsx';
import { ModalActions } from './ModalActions.tsx';
import { useUnsavedChangesGuard } from './useUnsavedChangesGuard.ts';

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
  isSubmitting: boolean;
  // The values differ from the ones the form opened with: leaving asks first.
  hasUnsavedChanges: boolean;
  // A failure that belongs to no one field.
  formError?: string;
  children: ReactNode;
};

// A modal holding a form, its fields first and its buttons last; it fills the
// screen on phones.
export function FormModal({
  isOpen,
  title,
  onRequestClose,
  onClosed,
  focusTargetWithoutOpener,
  onSubmit,
  submitLabel,
  startAction,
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
      shouldFillNarrowScreen
    >
      <Form onSubmit={onSubmit}>
        {formError !== undefined && <ErrorMessage>{formError}</ErrorMessage>}
        {children}
        <ModalActions startAction={startAction}>
          <Button onClick={() => void requestClose()} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            {submitLabel}
          </Button>
        </ModalActions>
      </Form>
    </Modal>
  );
}
