import { useController, type Control } from 'react-hook-form';

import { RemainingCharacters } from '@/shared/ui/RemainingCharacters.tsx';
import { Textarea } from '@/shared/ui/Textarea.tsx';

import { NOTE_MAX_LENGTH, type NoteFormValues } from '../domain/noteForm.ts';

type NoteContentFieldProps = {
  control: Control<NoteFormValues>;
  label: string;
  // While saving: a change made then would be lost with the saved form.
  isLocked: boolean;
};

export function NoteContentField({
  control,
  label,
  isLocked,
}: NoteContentFieldProps) {
  const {
    field,
    fieldState: { error },
  } = useController({ control, name: 'content' });

  return (
    <Textarea
      {...field}
      label={label}
      corner={
        <RemainingCharacters text={field.value} maxLength={NOTE_MAX_LENGTH} />
      }
      hasSaveHint
      readOnly={isLocked}
      error={error?.message}
    />
  );
}
