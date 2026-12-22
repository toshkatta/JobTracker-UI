import { useEffect, useEffectEvent } from 'react';

import { useUnsavedChanges } from './unsavedChanges.ts';

type UnsavedChangesGuardOptions = {
  isOpen: boolean;
  hasUnsavedChanges: boolean;
  isSubmitting: boolean;
  close: () => void;
};

// Reports an open form's unsaved changes, so leaving the page asks first, and
// returns the form's own close request, which asks about this form alone.
export function useUnsavedChangesGuard({
  isOpen,
  hasUnsavedChanges,
  isSubmitting,
  close,
}: UnsavedChangesGuardOptions) {
  const { reportForm, askToDiscard } = useUnsavedChanges();
  const discard = useEffectEvent(() => {
    close();
  });

  useEffect(() => {
    if (!isOpen || (!hasUnsavedChanges && !isSubmitting)) {
      return;
    }
    return reportForm({
      isSaving: isSubmitting,
      hasUnsavedChanges,
      discard: () => {
        discard();
      },
    });
  }, [isOpen, hasUnsavedChanges, isSubmitting, reportForm]);

  async function requestClose() {
    if (isSubmitting) {
      return;
    }
    if (!hasUnsavedChanges || (await askToDiscard())) {
      close();
    }
  }

  return { requestClose };
}
