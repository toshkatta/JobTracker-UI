import { toast } from 'sonner';

// Error toasts stay until dismissed, because they say what to do next.
export const notify = {
  success: (message: string) => showOrHold(() => toast.success(message)),
  info: (message: string) => showOrHold(() => toast.info(message)),
  error: (message: string) =>
    showOrHold(() => toast.error(message, { duration: Infinity })),
};

type ShowToast = () => void;

// Modals can stack, so held toasts show only once the last one lets go.
let holdCount = 0;
let heldToasts: ShowToast[] = [];

function showOrHold(showToast: ShowToast) {
  if (holdCount > 0) {
    heldToasts = [...heldToasts, showToast];
    return;
  }
  showToast();
}

// For the shared Modal: a toast shown while one is open would sit behind its
// backdrop. Returns the release.
export function holdToasts() {
  holdCount += 1;
  let isReleased = false;
  return function releaseToasts() {
    if (isReleased) {
      return;
    }
    isReleased = true;
    holdCount -= 1;
    if (holdCount === 0) {
      showHeldToasts();
    }
  };
}

function showHeldToasts() {
  const toasts = heldToasts;
  heldToasts = [];
  toasts.forEach((showToast) => {
    showToast();
  });
}

// Only for route tests: a newly mounted toaster shows every toast still open,
// and one still held would show in the next test.
export function dismissAllToasts() {
  heldToasts = [];
  toast.dismiss();
}
