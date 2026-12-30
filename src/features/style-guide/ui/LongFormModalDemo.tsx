import { useState } from 'react';

import type { EnteredDateTime } from '@/shared/time/enteredDateTime.ts';
import { Button } from '@/shared/ui/Button.tsx';
import { DateTimeField } from '@/shared/ui/DateTimeField.tsx';
import { FormModal } from '@/shared/ui/FormModal.tsx';
import { Select } from '@/shared/ui/Select.tsx';
import { Textarea } from '@/shared/ui/Textarea.tsx';
import { TextField } from '@/shared/ui/TextField.tsx';

const SIZES = [
  { value: 'small', text: 'Small' },
  { value: 'large', text: 'Large' },
] as const;

type Size = (typeof SIZES)[number]['value'];

// More fields than a laptop's window has room for, so they scroll between the
// title and the buttons. Saving always fails, to show its message above them.
export function LongFormModalDemo() {
  const [isOpen, setIsOpen] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [size, setSize] = useState<Size>('small');
  const [when, setWhen] = useState<EnteredDateTime>(null);

  function openForm() {
    setFormError(undefined);
    setIsOpen(true);
  }

  return (
    <>
      <Button onClick={openForm}>Open long form modal</Button>
      <FormModal
        isOpen={isOpen}
        title="Long example form"
        onRequestClose={() => setIsOpen(false)}
        onSubmit={(event) => {
          event.preventDefault();
          setFormError("Couldn't save the example. Try again.");
        }}
        submitLabel="Save"
        isSubmitting={false}
        hasUnsavedChanges={false}
        formError={formError}
      >
        <TextField label="Title" />
        <TextField label="Place" />
        <TextField label="Contact" />
        <Textarea label="Description" />
        <Textarea label="Requirements" />
        <Select label="Size" options={SIZES} value={size} onChange={setSize} />
        <DateTimeField label="When" value={when} onChange={setWhen} />
      </FormModal>
    </>
  );
}
