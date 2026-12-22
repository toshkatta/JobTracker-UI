import { useRef, useState, type ReactNode, type RefObject } from 'react';

import { Button } from './Button.tsx';
import { ErrorMessage } from './ErrorMessage.tsx';
import { Modal } from './Modal.tsx';
import { ModalActions } from './ModalActions.tsx';

// What an async action ended with: done, it closes the confirmation and then
// runs `afterClose`, so a toast or a navigation comes once it has gone.
export type ConfirmationResult =
  | { outcome: 'done'; afterClose: () => void }
  | { outcome: 'failed'; message: string };

// `immediate` closes the confirmation at once, as an optimistic change does;
// `async` keeps it open, unable to close, until the action has finished.
export type ConfirmationAction =
  | { kind: 'immediate'; run: () => void }
  | { kind: 'async'; run: () => Promise<ConfirmationResult> };

type ConfirmationProps = {
  isOpen: boolean;
  title: string;
  message: ReactNode;
  cancelLabel: string;
  confirmLabel: string;
  action: ConfirmationAction;
  // Cancel, Escape, the close button, or a finished action.
  onClose: () => void;
  // As in Modal: for an action that takes the opener away.
  focusTargetWithoutOpener?: RefObject<HTMLElement | null>;
};

type ActionState =
  | { phase: 'idle' }
  | { phase: 'running' }
  | { phase: 'failed'; message: string };

const IDLE: ActionState = { phase: 'idle' };

export function Confirmation({
  isOpen,
  title,
  message,
  cancelLabel,
  confirmLabel,
  action,
  onClose,
  focusTargetWithoutOpener,
}: ConfirmationProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const afterCloseRef = useRef<() => void>(undefined);
  const [actionState, setActionState] = useState<ActionState>(IDLE);
  const isRunning = actionState.phase === 'running';

  function requestClose() {
    if (!isRunning) {
      onClose();
    }
  }

  async function runAction() {
    if (action.kind === 'immediate') {
      action.run();
      onClose();
      return;
    }
    setActionState({ phase: 'running' });
    const result = await action.run();
    if (result.outcome === 'failed') {
      setActionState({ phase: 'failed', message: result.message });
      return;
    }
    afterCloseRef.current = result.afterClose;
    onClose();
  }

  function finishClosing() {
    setActionState(IDLE);
    const afterClose = afterCloseRef.current;
    afterCloseRef.current = undefined;
    afterClose?.();
  }

  return (
    <Modal
      isOpen={isOpen}
      title={title}
      description={message}
      onRequestClose={requestClose}
      onClosed={finishClosing}
      initialFocusRef={cancelButtonRef}
      focusTargetWithoutOpener={focusTargetWithoutOpener}
    >
      {actionState.phase === 'failed' && (
        <ErrorMessage>{actionState.message}</ErrorMessage>
      )}
      <ModalActions>
        <Button
          ref={cancelButtonRef}
          onClick={requestClose}
          disabled={isRunning}
        >
          {cancelLabel}
        </Button>
        <Button
          variant="danger"
          isLoading={isRunning}
          onClick={() => void runAction()}
        >
          {confirmLabel}
        </Button>
      </ModalActions>
    </Modal>
  );
}
