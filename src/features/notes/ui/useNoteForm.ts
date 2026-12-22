import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import {
  mapProblemToFormErrors,
  type Problem,
} from '@/shared/api/problemErrors.ts';
import { CANT_REACH_SERVER } from '@/shared/ui/messages.ts';

import {
  NOTE_FIELDS,
  noteFormSchema,
  type NoteFormValues,
} from '../domain/noteForm.ts';

// What leaves the form open, with the reason shown, for another try.
type NoteFormFailure =
  | { outcome: 'rejected'; problem: Problem }
  | { outcome: 'unreachable' }
  | { outcome: 'failed' };

const FAILED_MESSAGE = "Couldn't save the note. Try again.";

const failureMessages = {
  unreachable: CANT_REACH_SERVER,
  failed: FAILED_MESSAGE,
} satisfies Record<'unreachable' | 'failed', string>;

export function useNoteForm({
  defaultValues,
}: {
  defaultValues: NoteFormValues;
}) {
  const form = useForm({
    resolver: zodResolver(noteFormSchema),
    defaultValues,
  });
  const { setError } = form;

  function showFailure(failure: NoteFormFailure) {
    if (failure.outcome === 'rejected') {
      showBackendErrors(failure.problem);
      return;
    }
    setError('root', { message: failureMessages[failure.outcome] });
  }

  // A 400 that names no field the form has gets the form's own message rather
  // than the API's.
  function showBackendErrors(problem: Problem) {
    const { fieldErrors } = mapProblemToFormErrors({
      problem,
      fields: NOTE_FIELDS,
    });
    if (fieldErrors.length === 0) {
      setError('root', { message: FAILED_MESSAGE });
    }
    fieldErrors.forEach(({ field, message }) => {
      setError(field, { message }, { shouldFocus: true });
    });
  }

  return { form, showFailure };
}
