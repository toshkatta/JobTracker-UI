import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
} from 'react';

import { Button } from './Button.tsx';
import { X } from './icons.ts';
import { joinTokens } from './joinTokens.ts';
import { holdToasts } from './notify.ts';
import { PopupContainerContext } from './popupContainer.ts';
import { lockPageScroll } from './scrollLock.ts';
import { waitForAnimations } from './waitForAnimations.ts';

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

// A native modal <dialog>: the page behind is inert, and focus returns to the
// opener when it closes. It stays mounted while closed, so it can animate out.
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
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();
  const bodyRef = useRef<HTMLDivElement>(null);
  const focusInitialElement = useEffectEvent(() => {
    const element =
      initialFocusRef?.current ??
      bodyRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    element?.focus();
  });
  const finishClosing = useEffectEvent(() => {
    // Not when the opener has it back, or the User has moved it on meanwhile.
    if (document.activeElement === document.body) {
      // No scrolling, as when the browser returns focus to an opener.
      focusTargetWithoutOpener?.current?.focus({ preventScroll: true });
    }
    onClosed?.();
  });

  useEffect(() => {
    if (dialog === null || !isOpen) {
      return;
    }
    dialog.showModal();
    focusInitialElement();
    const unlockPageScroll = lockPageScroll();
    const releaseToasts = holdToasts();
    return () => {
      unlockPageScroll();
      dialog.close();
      void waitForAnimations(dialog).then(() => {
        releaseToasts();
        // Reopened meanwhile, as React's development double effects do.
        if (!dialog.open) {
          finishClosing();
        }
      });
    };
  }, [dialog, isOpen]);

  // On keydown: Chrome closes a dialog on a second Escape despite a prevented
  // cancel. A popup inside stops its own Escape, so only the topmost reacts.
  function requestCloseOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.defaultPrevented) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    onRequestClose();
  }

  // Other close requests, such as Android's back gesture.
  function requestCloseOnCancel(event: SyntheticEvent) {
    event.preventDefault();
    onRequestClose();
  }

  return (
    <dialog
      ref={setDialog}
      className={joinTokens([
        styles.modal,
        shouldFillNarrowScreen && styles.fillsNarrowScreen,
      ])}
      aria-labelledby={titleId}
      aria-describedby={description === undefined ? undefined : descriptionId}
      onKeyDown={requestCloseOnEscape}
      onCancel={requestCloseOnCancel}
    >
      <PopupContainerContext value={dialog}>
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
      </PopupContainerContext>
    </dialog>
  );
}
