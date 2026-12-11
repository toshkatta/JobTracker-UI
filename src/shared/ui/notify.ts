import { toast } from 'sonner';

// Error toasts stay until dismissed, because they say what to do next.
export const notify = {
  success: (message: string) => toast.success(message),
  info: (message: string) => toast.info(message),
  error: (message: string) => toast.error(message, { duration: Infinity }),
};

// Only for route tests: a newly mounted toaster shows every toast still open.
export function dismissAllToasts() {
  toast.dismiss();
}
