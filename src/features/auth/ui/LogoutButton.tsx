import { Button } from '@/shared/ui/Button.tsx';
import { LogOut } from '@/shared/ui/icons.ts';
import { notify } from '@/shared/ui/notify.ts';

import { useLogOut } from '../api/sessionMutations.ts';

export function LogoutButton() {
  // Not through useSession: a mutation's pending state belongs to the call
  // that started it, and the spinner shows this button's own logout.
  const { mutateAsync: logOut, isPending: isLoggingOut } = useLogOut();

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
