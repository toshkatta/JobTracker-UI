import { useBlocker } from '@tanstack/react-router';
import { useCallback, useState, type ReactNode } from 'react';

import { Confirmation } from './Confirmation.tsx';
import { UnsavedChangesContext, type GuardedForm } from './unsavedChanges.ts';

type UnsavedChangesProviderProps = {
  children: ReactNode;
};

type Question = {
  answer: (shouldDiscard: boolean) => void;
};

// Knows every form's unsaved changes, so leaving the page asks once for all of
// them: on any navigation without `ignoreBlocker`; reload and closing, natively.
export function UnsavedChangesProvider({
  children,
}: UnsavedChangesProviderProps) {
  const [guardedForms, setGuardedForms] = useState<readonly GuardedForm[]>([]);
  const [question, setQuestion] = useState<Question>();
  const [isLeaving, setIsLeaving] = useState(false);
  const isSaving = guardedForms.some((form) => form.isSaving);
  const hasUnsavedChanges = guardedForms.some((form) => form.hasUnsavedChanges);

  // A forced navigation took the forms away while it was asking about them.
  if (question !== undefined && !hasUnsavedChanges) {
    setQuestion(undefined);
  }

  useBlocker({
    shouldBlockFn: async () => {
      const canLeave = await confirmLeaving();
      if (canLeave) {
        discardAll();
      }
      return !canLeave;
    },
    disabled: guardedForms.length === 0,
  });

  // Stable, as forms report from an effect.
  const reportForm = useCallback((form: GuardedForm) => {
    setGuardedForms((forms) => [...forms, form]);
    return function withdrawForm() {
      setGuardedForms((forms) => forms.filter((other) => other !== form));
    };
  }, []);

  async function confirmLeaving() {
    if (isSaving || isLeaving) {
      return false;
    }
    return !hasUnsavedChanges || (await askToDiscard());
  }

  // Asked again while open, as by back over a modal's own question, the newest
  // asker gets the answer.
  function askToDiscard() {
    return new Promise<boolean>((resolve) => {
      setQuestion({ answer: resolve });
    });
  }

  async function leavePage(leave: () => Promise<void>) {
    if (!(await confirmLeaving())) {
      return;
    }
    setIsLeaving(true);
    try {
      await leave();
    } finally {
      setIsLeaving(false);
    }
  }

  // Closes their modals too, for a navigation that stays on the page, as back
  // within the list.
  function discardAll() {
    guardedForms.forEach((form) => {
      form.discard();
    });
  }

  // Also after "Discard", where the second answer changes nothing.
  function keepEditing() {
    question?.answer(false);
    setQuestion(undefined);
  }

  return (
    <UnsavedChangesContext value={{ reportForm, askToDiscard, leavePage }}>
      {/* First, so it closes first and hands focus back to the form before
          the form hands it to its opener. */}
      <Confirmation
        isOpen={question !== undefined}
        title="Discard changes?"
        message="Your changes will be lost."
        cancelLabel="Keep editing"
        confirmLabel="Discard"
        action={{ kind: 'immediate', run: () => question?.answer(true) }}
        onClose={keepEditing}
      />
      {children}
    </UnsavedChangesContext>
  );
}
