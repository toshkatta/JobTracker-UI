import { toast } from 'sonner';

import { isModalOnScreen, runOnceModalsGone } from './onScreen.ts';

// Error toasts stay until dismissed, because they say what to do next.
export const notify = {
  success: (message: string) => showOrHold(() => toast.success(message)),
  info: (message: string) => showOrHold(() => toast.info(message)),
  error: (message: string) =>
    showOrHold(() => toast.error(message, { duration: Infinity })),
};

type ShowToast = () => void;

let heldToasts: ShowToast[] = [];

// A toast shown while a modal is on screen would sit behind its backdrop.
function showOrHold(showToast: ShowToast) {
  if (!isModalOnScreen()) {
    showToast();
    return;
  }
  if (heldToasts.length === 0) {
    runOnceModalsGone(showHeldToasts);
  }
  heldToasts = [...heldToasts, showToast];
}

function showHeldToasts() {
  const toasts = heldToasts;
  heldToasts = [];
  toasts.forEach((showToast) => {
    showToast();
  });
}

// Those on screen and those held: for a session that ended, whose toasts the
// next User mustn't see.
export function dismissAllToasts() {
  heldToasts = [];
  const ids = toast.getToasts().map(({ id }) => id);
  toast.dismiss();
  // Again: Sonner adds a toast in a timer, so one raised just before this may
  // not be there yet.
  setTimeout(() => {
    ids.forEach((id) => {
      toast.dismiss(id);
    });
  });
}
