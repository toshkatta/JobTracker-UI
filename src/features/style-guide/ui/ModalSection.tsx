import { useState } from 'react';

import { Button } from '@/shared/ui/Button.tsx';
import { Confirmation } from '@/shared/ui/Confirmation.tsx';
import { Modal } from '@/shared/ui/Modal.tsx';
import { Select } from '@/shared/ui/Select.tsx';

import styles from './StyleGuidePage.module.css';

const SIZES = [
  { value: 'small', text: 'Small' },
  { value: 'medium', text: 'Medium' },
  { value: 'large', text: 'Large' },
] as const;

type Size = (typeof SIZES)[number]['value'];

// A modal with a select inside, and a confirmation that opens on top of it.
export function ModalSection() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [size, setSize] = useState<Size>('medium');

  return (
    <section className={styles.section} aria-labelledby="modal">
      <h2 id="modal">Modal</h2>
      <div className={styles.row}>
        <Button onClick={() => setIsModalOpen(true)}>Open modal</Button>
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
          action={{ kind: 'immediate', run: () => setIsModalOpen(false) }}
          onClose={() => setIsConfirming(false)}
        />
      </Modal>
    </section>
  );
}
