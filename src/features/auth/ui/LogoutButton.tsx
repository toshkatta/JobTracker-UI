import { Button } from '@/shared/ui/Button.tsx';
import { LogOut } from '@/shared/ui/icons.ts';
import { notify } from '@/shared/ui/notify.ts';

import { useSession } from '../api/useSession.ts';

export function LogoutButton() {
  const { logOut, isLoggingOut } = useSession();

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
        void tryLogOut();
      }}
    />
  );
}
