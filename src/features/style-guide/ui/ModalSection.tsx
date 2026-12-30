import { useState } from 'react';

import type { EnteredDateTime } from '@/shared/time/enteredDateTime.ts';
import { Button } from '@/shared/ui/Button.tsx';
import { Confirmation } from '@/shared/ui/Confirmation.tsx';
import { DateTimeField } from '@/shared/ui/DateTimeField.tsx';
import { FormModal } from '@/shared/ui/FormModal.tsx';
import { Modal } from '@/shared/ui/Modal.tsx';
import { Select } from '@/shared/ui/Select.tsx';
import { Textarea } from '@/shared/ui/Textarea.tsx';
import { TextField } from '@/shared/ui/TextField.tsx';

import { FiltersModalDemo } from './FiltersModalDemo.tsx';
import { LongFormModalDemo } from './LongFormModalDemo.tsx';

import styles from './StyleGuidePage.module.css';

const SIZES = [
  { value: 'small', text: 'Small' },
  { value: 'medium', text: 'Medium' },
  { value: 'large', text: 'Large' },
] as const;

type Size = (typeof SIZES)[number]['value'];

// A modal with a select inside, and a confirmation that opens on top of it;
// a form modal, which saves by closing; and one too long for the window.
export function ModalSection() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [when, setWhen] = useState<EnteredDateTime>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [size, setSize] = useState<Size>('medium');

  return (
    <section className={styles.section} aria-labelledby="modal">
      <h2 id="modal">Modal</h2>
      <div className={styles.row}>
        <Button onClick={() => setIsModalOpen(true)}>Open modal</Button>
        <Button onClick={() => setIsFormOpen(true)}>Open form modal</Button>
        <LongFormModalDemo />
      </div>
      <Modal
        isOpen={isModalOpen}
        title="Example modal"
        onRequestClose={() => setIsModalOpen(false)}
      >
        <Select label="Size" options={SIZES} value={size} onChange={setSize} />
        <div className={styles.row}>
          <Button onClick={() => setIsConfirming(true)}>Discard changes</Button>
        </div>
        <Confirmation
          isOpen={isConfirming}
          title="Discard changes?"
          message="Your changes to this example will be lost."
          cancelLabel="Keep editing"
          confirmLabel="Discard"
          onConfirm={() => setIsModalOpen(false)}
          onClose={() => setIsConfirming(false)}
        />
      </Modal>
      <FormModal
        isOpen={isFormOpen}
        title="Example form"
        onRequestClose={() => setIsFormOpen(false)}
        onSubmit={(event) => {
          event.preventDefault();
          setIsFormOpen(false);
        }}
        submitLabel="Save"
        isSubmitting={false}
        hasUnsavedChanges={false}
      >
        <TextField label="Title" />
        <DateTimeField label="When" value={when} onChange={setWhen} />
        <Textarea label="Description" />
      </FormModal>
      <FiltersModalDemo />
    </section>
  );
}
