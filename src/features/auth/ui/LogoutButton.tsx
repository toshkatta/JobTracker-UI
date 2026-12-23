import { Button } from '@/shared/ui/Button.tsx';
import { LogOut } from '@/shared/ui/icons.ts';

import { useLogoutControl } from './useLogoutControl.ts';

export function LogoutButton() {
  const { isLoggingOut, requestLogout } = useLogoutControl();

  return (
    <Button
      icon={LogOut}
      iconSize="medium"
      label="Log out"
      isLoading={isLoggingOut}
      onClick={requestLogout}
    />
  );
}
