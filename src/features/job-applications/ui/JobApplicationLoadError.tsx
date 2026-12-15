import type { LoadFailureReason } from '@/shared/api/requestFailure.ts';
import { LoadError } from '@/shared/ui/LoadError.tsx';
import { CANT_REACH_SERVER } from '@/shared/ui/messages.ts';

type JobApplicationLoadErrorProps = {
  reason: LoadFailureReason;
  // What failed to load, in the User's words: "Couldn't load …".
  failedMessage: string;
  onRetry: () => void;
  isRetrying: boolean;
};

export function JobApplicationLoadError({
  reason,
  failedMessage,
  onRetry,
  isRetrying,
}: JobApplicationLoadErrorProps) {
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
