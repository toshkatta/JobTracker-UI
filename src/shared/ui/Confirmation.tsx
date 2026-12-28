import { useRef, type ReactNode, type RefObject } from 'react';

import { Button } from './Button.tsx';
import { Modal } from './Modal.tsx';
import { ModalActions } from './ModalActions.tsx';

type ConfirmationProps = {
  isOpen: boolean;
  title: string;
  message: ReactNode;
  cancelLabel: string;
  confirmLabel: string;
  // Runs once, and the confirmation closes without waiting for it.
  onConfirm: () => void;
  // Cancel, Escape, the close button, or confirming.
  onClose: () => void;
  // As in Modal: for a navigation, which would cut the closing short.
  onClosed?: () => void;
  // As in Modal: for an action that takes the opener away.
  focusTargetWithoutOpener?: RefObject<HTMLElement | null>;
};

export function Confirmation({
  isOpen,
  title,
  message,
  cancelLabel,
  confirmLabel,
  onConfirm,
  onClose,
  onClosed,
  focusTargetWithoutOpener,
}: ConfirmationProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  function confirm() {
    // It can still be pressed while it animates out.
    if (!isOpen) {
      return;
    }
    onConfirm();
    onClose();
  }

  return (
    <Modal
      isOpen={isOpen}
      title={title}
      description={message}
      onRequestClose={onClose}
      onClosed={onClosed}
      initialFocusRef={cancelButtonRef}
      focusTargetWithoutOpener={focusTargetWithoutOpener}
    >
      <ModalActions>
        <Button ref={cancelButtonRef} onClick={onClose}>
          {cancelLabel}
        </Button>
        <Button variant="danger" onClick={confirm}>
          {confirmLabel}
        </Button>
      </ModalActions>
    </Modal>
  );
}
