import { useId, useRef, type ReactNode, type RefObject } from 'react';

import { Button } from './Button.tsx';
import { X } from './icons.ts';
import { joinTokens } from './joinTokens.ts';
import { ModalDialog } from './ModalDialog.tsx';

import styles from './Modal.module.css';

const FOCUSABLE_SELECTOR = [
  'input:not(:disabled)',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  'button:not(:disabled)',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

type ModalProps = {
  isOpen: boolean;
  title: string;
  // Read out with the title when the modal opens.
  description?: ReactNode;
  // Escape and the close button only ask: the owner closes the modal by
  // setting isOpen, or keeps it open, as while its action runs.
  onRequestClose: () => void;
  // Once the closing animation has finished: leaving the page before then
  // would cut it short.
  onClosed?: () => void;
  // Takes focus when the modal opens; otherwise the content's first focusable
  // element does, such as a form's first field, rather than the close button.
  initialFocusRef?: RefObject<HTMLElement | null>;
  // Gets focus after closing if the button that opened the modal was removed
  // meanwhile. Pass the heading of the section the button was in.
  focusTargetWithoutOpener?: RefObject<HTMLElement | null>;
  // On narrow screens, as form modals do, so their fields have room.
  shouldFillNarrowScreen?: boolean;
  children: ReactNode;
};

// Zooms in over the page behind, which can't be used until it closes.
export function Modal({
  isOpen,
  title,
  description,
  onRequestClose,
  onClosed,
  initialFocusRef,
  focusTargetWithoutOpener,
  shouldFillNarrowScreen = false,
  children,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const bodyRef = useRef<HTMLDivElement>(null);

  function getInitialFocus() {
    return (
      initialFocusRef?.current ??
      bodyRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)
    );
  }

  return (
    <ModalDialog
      isOpen={isOpen}
      className={joinTokens([
        styles.modal,
        shouldFillNarrowScreen && styles.fillsNarrowScreen,
      ])}
      labelledBy={titleId}
      describedBy={description === undefined ? undefined : descriptionId}
      onRequestClose={onRequestClose}
      onClosed={onClosed}
      getInitialFocus={getInitialFocus}
      focusTargetWithoutOpener={focusTargetWithoutOpener}
    >
      <div className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <Button icon={X} label="Close" onClick={onRequestClose} />
      </div>
      {description !== undefined && (
        <p id={descriptionId} className={styles.description}>
          {description}
        </p>
      )}
      <div ref={bodyRef} className={styles.body}>
        {children}
      </div>
    </ModalDialog>
  );
}
