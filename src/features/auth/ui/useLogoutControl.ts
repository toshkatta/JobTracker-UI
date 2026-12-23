import { notify } from '@/shared/ui/notify.ts';
import { useUnsavedChanges } from '@/shared/ui/unsavedChanges.ts';

import { useSession } from '../api/useSession.ts';

type LogoutControlOptions = {
  // Before the toast, such as to close the menu that would hide it.
  onFailed?: () => void;
};

// What every logout control does when pressed, whatever it looks like.
export function useLogoutControl({ onFailed }: LogoutControlOptions = {}) {
  const { logOut, isLoggingOut } = useSession();
  const { leavePage } = useUnsavedChanges();

  async function tryLogOut() {
    const outcome = await logOut();
    if (outcome === 'failed') {
      onFailed?.();
      notify.error("Couldn't log out. Try again.");
    }
  }

  return {
    isLoggingOut,
    requestLogout: () => {
      void leavePage(tryLogOut);
    },
  };
}
