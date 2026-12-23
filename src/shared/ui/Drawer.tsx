import { useId, useRef, type ReactNode, type RefObject } from 'react';

import { Button } from './Button.tsx';
import { X } from './icons.ts';
import { ModalDialog } from './ModalDialog.tsx';
import { VisuallyHidden } from './VisuallyHidden.tsx';

import styles from './Drawer.module.css';

type DrawerProps = {
  isOpen: boolean;
  title: string;
  closeLabel: string;
  // Escape, the close button and a click on the backdrop only ask: the owner
  // closes the drawer, or keeps it open, as while its action runs.
  onRequestClose: () => void;
  // As in Modal: for a drawer whose opener can go while it is open.
  focusTargetWithoutOpener?: RefObject<HTMLElement | null>;
  // Beside the close button.
  heading: ReactNode;
  children: ReactNode;
};

// Slides in from the right. Unlike a Modal, a click on the backdrop closes it,
// so it must hold no form whose input could be lost.
export function Drawer({
  isOpen,
  title,
  closeLabel,
  onRequestClose,
  focusTargetWithoutOpener,
  heading,
  children,
}: DrawerProps) {
  const titleId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <ModalDialog
      isOpen={isOpen}
      className={styles.drawer}
      labelledBy={titleId}
      onRequestClose={onRequestClose}
      onBackdropClick={onRequestClose}
      getInitialFocus={() => closeButtonRef.current}
      focusTargetWithoutOpener={focusTargetWithoutOpener}
    >
      <div className={styles.content}>
        <VisuallyHidden>
          <span id={titleId}>{title}</span>
        </VisuallyHidden>
        <div className={styles.top}>
          <div className={styles.heading}>{heading}</div>
          <Button
            ref={closeButtonRef}
            icon={X}
            iconSize="medium"
            label={closeLabel}
            onClick={onRequestClose}
          />
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    </ModalDialog>
  );
}
