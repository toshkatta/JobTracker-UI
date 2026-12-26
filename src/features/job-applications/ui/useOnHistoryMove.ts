import { useRouter } from '@tanstack/react-router';
import { useEffect, useEffectEvent } from 'react';

type UseOnHistoryMoveOptions = {
  isEnabled: boolean;
  onMove: () => void;
};

// Runs on back and forward, never on a navigation the app makes itself.
export function useOnHistoryMove({
  isEnabled,
  onMove,
}: UseOnHistoryMoveOptions) {
  const { history } = useRouter();
  const reportMove = useEffectEvent(onMove);

  useEffect(() => {
    if (!isEnabled) {
      return;
    }
    return history.subscribe(({ action }) => {
      if (action.type !== 'PUSH' && action.type !== 'REPLACE') {
        reportMove();
      }
    });
  }, [history, isEnabled]);
}
