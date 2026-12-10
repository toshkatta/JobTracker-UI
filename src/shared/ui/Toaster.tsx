import { Toaster as SonnerToaster } from 'sonner';

import { CircleCheck, CircleX, Info, X } from './icons.ts';
import styles from './Toaster.module.css';

// docs/ui-behaviour.md, "Notifications".
const TOAST_DURATION_MS = 5000;
const MAX_VISIBLE_TOASTS = 3;
const TOAST_OFFSET = 'var(--space-6)';

// Shows the toasts from `notify`. Mounted once, at the app root.
export function Toaster() {
  return (
    <SonnerToaster
      className={styles.toaster}
      position="top-center"
      offset={TOAST_OFFSET}
      visibleToasts={MAX_VISIBLE_TOASTS}
      duration={TOAST_DURATION_MS}
      closeButton
      icons={{
        success: <CircleCheck />,
        info: <Info />,
        error: <CircleX />,
        close: <X />,
      }}
      toastOptions={{
        unstyled: true,
        closeButtonAriaLabel: 'Close',
        classNames: {
          toast: styles.toast,
          icon: styles.icon,
          content: styles.content,
          title: styles.title,
          closeButton: styles.closeButton,
          success: styles.success,
          info: styles.info,
          error: styles.error,
        },
      }}
    />
  );
}
