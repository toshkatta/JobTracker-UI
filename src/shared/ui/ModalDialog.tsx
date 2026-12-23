import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
} from 'react';

import { joinTokens } from './joinTokens.ts';
import { listenForLostEscape } from './lostEscape.ts';
import { holdToasts } from './notify.ts';
import { PopupContainerContext } from './popupContainer.ts';
import { lockPageScroll } from './scrollLock.ts';
import { waitForAnimations } from './waitForAnimations.ts';

import styles from './ModalDialog.module.css';

// React's event, or the browser's own.
type KeyPress = Pick<
  KeyboardEvent,
  'key' | 'defaultPrevented' | 'preventDefault' | 'stopPropagation'
>;

type ModalDialogProps = {
  isOpen: boolean;
  // The look, and where it moves from: see ModalDialog.module.css.
  className?: string;
  labelledBy: string;
  describedBy?: string;
  // Escape and Android's back gesture only ask: the owner closes the dialog by
  // setting isOpen, or keeps it open, as while its action runs.
  onRequestClose: () => void;
  // Without it, a click on the backdrop does nothing. The content must fill the
  // dialog, or a click on the dialog's padding counts too.
  onBackdropClick?: () => void;
  // Once the closing animation has finished: leaving the page before then
  // would cut it short.
  onClosed?: () => void;
  // Called once the dialog shows, for the element that takes focus.
  getInitialFocus: () => HTMLElement | null | undefined;
  // Gets focus after closing if the button that opened the dialog has gone.
  focusTargetWithoutOpener?: RefObject<HTMLElement | null>;
  children: ReactNode;
};

// The behaviour Modal and Drawer share. A native modal <dialog>: the page
// behind is inert. It stays mounted while closed, so it can animate out.
export function ModalDialog({
  isOpen,
  className,
  labelledBy,
  describedBy,
  onRequestClose,
  onBackdropClick,
  onClosed,
  getInitialFocus,
  focusTargetWithoutOpener,
  children,
}: ModalDialogProps) {
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const hasPressStartedOnBackdropRef = useRef(false);
  const focusInitialElement = useEffectEvent(() => {
    getInitialFocus()?.focus();
  });
  const finishClosing = useEffectEvent(() => {
    // Not when the opener has it back, or the User has moved it on meanwhile.
    if (document.activeElement === document.body) {
      // No scrolling, as when the browser returns focus to an opener.
      focusTargetWithoutOpener?.current?.focus({ preventScroll: true });
    }
    onClosed?.();
  });

  const requestCloseOnLostEscape = useEffectEvent(requestCloseOnEscape);

  useEffect(() => {
    if (dialog === null || !isOpen) {
      return;
    }
    dialog.showModal();
    focusInitialElement();
    const unlockPageScroll = lockPageScroll();
    const releaseToasts = holdToasts();
    const stopListening = listenForLostEscape((event) =>
      requestCloseOnLostEscape(event),
    );
    return () => {
      stopListening();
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

  // On keydown: Chrome closes a dialog on a repeated Escape despite a prevented
  // cancel. A popup inside stops its own Escape, so only the topmost reacts.
  function requestCloseOnEscape(event: KeyPress) {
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

  // The backdrop's events are sent to the <dialog> itself.
  function recordPressStart(event: MouseEvent) {
    hasPressStartedOnBackdropRef.current = event.target === event.currentTarget;
  }

  // Selecting text and letting go over the backdrop sends it a click too.
  function reportBackdropClick(event: MouseEvent) {
    if (
      event.target === event.currentTarget &&
      hasPressStartedOnBackdropRef.current
    ) {
      onBackdropClick?.();
    }
  }

  return (
    // Keyboard users close the dialog with Escape instead of the backdrop.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={setDialog}
      className={joinTokens([styles.dialog, className])}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onKeyDown={requestCloseOnEscape}
      onCancel={requestCloseOnCancel}
      onMouseDown={recordPressStart}
      onClick={reportBackdropClick}
    >
      <PopupContainerContext value={dialog}>{children}</PopupContainerContext>
    </dialog>
  );
}
