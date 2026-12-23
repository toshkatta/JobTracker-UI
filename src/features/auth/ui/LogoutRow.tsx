import { LogOut } from '@/shared/ui/icons.ts';
import { MenuRow } from '@/shared/ui/MenuRow.tsx';

import { useLogoutControl } from './useLogoutControl.ts';

type LogoutRowProps = {
  onFailed: () => void;
};

// The LogoutButton as a row of a menu.
export function LogoutRow({ onFailed }: LogoutRowProps) {
  const { isLoggingOut, requestLogout } = useLogoutControl({ onFailed });

  return (
    <MenuRow icon={LogOut} isLoading={isLoggingOut} onClick={requestLogout}>
      Log out
    </MenuRow>
  );
}
