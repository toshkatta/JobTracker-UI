import { useBlocker } from '@tanstack/react-router';
import { useState } from 'react';

type UnsavedChangesGuardOptions = {
  isOpen: boolean;
  hasUnsavedChanges: boolean;
  isSubmitting: boolean;
  close: () => void;
};

// Asks before an open form's unsaved changes go: on a close request and on any
// navigation without `ignoreBlocker`; reload and closing the tab, natively.
export function useUnsavedChangesGuard({
  isOpen,
  hasUnsavedChanges,
  isSubmitting,
  close,
}: UnsavedChangesGuardOptions) {
  const [isAskingToClose, setIsAskingToClose] = useState(false);
  const blocker = useBlocker({
    shouldBlockFn: blockEveryNavigation,
    disabled: !isOpen || !hasUnsavedChanges || isSubmitting,
    withResolver: true,
  });
  // A form can't close while saving, so nothing leaves it then, unasked.
  useBlocker({
    shouldBlockFn: blockEveryNavigation,
    disabled: !isOpen || !isSubmitting,
  });

  function requestClose() {
    if (isSubmitting) {
      return;
    }
    if (hasUnsavedChanges) {
      setIsAskingToClose(true);
      return;
    }
    close();
  }

  // Closes too when the navigation stays on the page, as back within the list.
  function discard() {
    close();
    blocker.proceed?.();
  }

  // Also after `discard`, where it changes nothing more.
  function keepEditing() {
    setIsAskingToClose(false);
    blocker.reset?.();
  }

  return {
    requestClose,
    isAskingToDiscard:
      isOpen && (isAskingToClose || blocker.status === 'blocked'),
    discard,
    keepEditing,
  };
}

function blockEveryNavigation() {
  return true;
}
