import { createContext, useContext } from 'react';

export type GuardedForm = {
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  discard: () => void;
};

type UnsavedChanges = {
  // Returns the withdrawal, for when the form is no longer guarded.
  reportForm: (form: GuardedForm) => () => void;
  // Shows "Discard changes?"; true on "Discard".
  askToDiscard: () => Promise<boolean>;
  // Runs `leave` unless the User keeps editing, refusing navigations until it
  // ends. It drops no changes, as leaving can still fail.
  leavePage: (leave: () => Promise<void>) => Promise<void>;
};

export const UnsavedChangesContext = createContext<UnsavedChanges | null>(null);

export function useUnsavedChanges() {
  const unsavedChanges = useContext(UnsavedChangesContext);
  if (unsavedChanges === null) {
    throw new Error('useUnsavedChanges needs an UnsavedChangesProvider');
  }
  return unsavedChanges;
}
