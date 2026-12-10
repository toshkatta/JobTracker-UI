import { Button } from '@/shared/ui/Button.tsx';
import { LogOut } from '@/shared/ui/icons.ts';

import { useSession } from '../api/useSession.ts';

export function LogoutButton() {
  const { logOut, isLoggingOut } = useSession();

  return (
    <Button
      variant="ghost"
      icon={LogOut}
      iconSize="medium"
      label="Log out"
      isLoading={isLoggingOut}
      onClick={() => {
        logOut();
      }}
    />
  );
}
