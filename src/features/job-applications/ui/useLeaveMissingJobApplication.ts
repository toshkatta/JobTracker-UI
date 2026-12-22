import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';

import { forgetMissingJobApplication } from './jobApplicationRoute.ts';

// For a request the API answers with 404 while the detail page is on screen.
// Stable across renders, so an effect can call it.
export function useLeaveMissingJobApplication() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useCallback(
    async (id: string) => {
      // A forced navigation: back skips the dead link, and no blocker asks.
      await navigate({ to: '/', replace: true, ignoreBlocker: true });
      // Only once the page has gone, which would otherwise ask for the
      // forgotten queries again.
      forgetMissingJobApplication({ queryClient, id });
    },
    [queryClient, navigate],
  );
}
