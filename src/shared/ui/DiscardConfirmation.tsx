import { Confirmation } from './Confirmation.tsx';
import type { useUnsavedChangesGuard } from './useUnsavedChangesGuard.ts';

type DiscardConfirmationProps = {
  guard: ReturnType<typeof useUnsavedChangesGuard>;
};

export function DiscardConfirmation({ guard }: DiscardConfirmationProps) {
  return (
    <Confirmation
      isOpen={guard.isAskingToDiscard}
      title="Discard changes?"
      message="Your changes will be lost."
      cancelLabel="Keep editing"
      confirmLabel="Discard"
      action={{ kind: 'immediate', run: guard.discard }}
      onClose={guard.keepEditing}
    />
  );
}
