import type { LoadFailureReason } from '@/shared/api/requestFailure.ts';

import { LoadError } from './LoadError.tsx';
import { CANT_REACH_SERVER } from './messages.ts';

type RequestLoadErrorProps = {
  reason: LoadFailureReason;
  // What failed to load, in the User's words: "Couldn't load …".
  failedMessage: string;
  onRetry: () => void;
  isRetrying: boolean;
};

// A load error that says why the request failed: no answer, or a failure.
export function RequestLoadError({
  reason,
  failedMessage,
  onRetry,
  isRetrying,
}: RequestLoadErrorProps) {
  const messages = {
    unreachable: CANT_REACH_SERVER,
    failed: failedMessage,
  } satisfies Record<LoadFailureReason, string>;

  return (
    <LoadError
      message={messages[reason]}
      onRetry={onRetry}
      isRetrying={isRetrying}
    />
  );
}
