import { useNavigate } from '@tanstack/react-router';

import { HOME_PATH } from '../domain/returnPath.ts';

// After logging in or registering, the User goes where they meant to go.
export function useGoToReturnPath() {
  // `from` does nothing at run time when navigating by href; the router's
  // types need it to let `to` be left out.
  const navigate = useNavigate({ from: '/' });
  return (returnPath: string | undefined) =>
    navigate({ href: returnPath ?? HOME_PATH });
}
