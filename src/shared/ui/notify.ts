import { toast } from 'sonner';

// The only module that shows toasts (CODING_STANDARDS.md, "Libraries"); the
// toaster mounted at the app root shows them. Error toasts stay until
// dismissed, because they say what to do next.
export const notify = {
  success: (message: string) => toast.success(message),
  info: (message: string) => toast.info(message),
  error: (message: string) => toast.error(message, { duration: Infinity }),
};

// Only route tests need it: every test file shares Sonner's memory, as they
// share the page, and a newly mounted toaster shows every toast still open.
export function dismissAllToasts() {
  toast.dismiss();
}
