import { Button } from '@/shared/ui/Button.tsx';
import { LogOut } from '@/shared/ui/icons.ts';
import { notify } from '@/shared/ui/notify.ts';
import { useUnsavedChanges } from '@/shared/ui/unsavedChanges.ts';

import { useSession } from '../api/useSession.ts';

export function LogoutButton() {
  const { logOut, isLoggingOut } = useSession();
  const { leavePage } = useUnsavedChanges();

  async function tryLogOut() {
    const outcome = await logOut();
    if (outcome === 'failed') {
      notify.error("Couldn't log out. Try again.");
    }
  }

  return (
    <Button
      variant="ghost"
      icon={LogOut}
      iconSize="medium"
      label="Log out"
      isLoading={isLoggingOut}
      onClick={() => {
        void leavePage(tryLogOut);
      }}
    />
  );
}
