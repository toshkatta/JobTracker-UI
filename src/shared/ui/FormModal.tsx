import type { FormEventHandler, ReactNode } from 'react';

import { Button } from './Button.tsx';
import { Confirmation } from './Confirmation.tsx';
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
  onSubmit: FormEventHandler<HTMLFormElement>;
  submitLabel: string;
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
  onSubmit,
  submitLabel,
  isSubmitting,
  hasUnsavedChanges,
  formError,
  children,
}: FormModalProps) {
  const guard = useUnsavedChangesGuard({
    isOpen,
    hasUnsavedChanges,
    isSubmitting,
    close: onRequestClose,
  });

  return (
    <>
      {/* First, so it closes first and hands focus back to the form before
          the form hands it to its opener. */}
      <Confirmation
        isOpen={guard.isAskingToDiscard}
        title="Discard changes?"
        message="Your changes will be lost."
        cancelLabel="Keep editing"
        confirmLabel="Discard"
        action={{ kind: 'immediate', run: guard.discard }}
        onClose={guard.keepEditing}
      />
      <Modal
        isOpen={isOpen}
        title={title}
        onRequestClose={guard.requestClose}
        onClosed={onClosed}
        shouldFillNarrowScreen
      >
        <Form onSubmit={onSubmit}>
          {formError !== undefined && <ErrorMessage>{formError}</ErrorMessage>}
          {children}
          <ModalActions>
            <Button onClick={guard.requestClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              {submitLabel}
            </Button>
          </ModalActions>
        </Form>
      </Modal>
    </>
  );
}
