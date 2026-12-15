import type { RequestFailureReason } from '@/shared/api/requestFailure.ts';
import { LoadError } from '@/shared/ui/LoadError.tsx';
import { CANT_REACH_SERVER } from '@/shared/ui/messages.ts';

type JobApplicationListErrorProps = {
  reason: RequestFailureReason;
  onRetry: () => void;
  isRetrying: boolean;
};

const loadErrorMessages = {
  unreachable: CANT_REACH_SERVER,
  failed: "Couldn't load your job applications.",
} satisfies Record<RequestFailureReason, string>;

export function JobApplicationListError({
  reason,
  onRetry,
  isRetrying,
}: JobApplicationListErrorProps) {
  return (
    <LoadError
      message={loadErrorMessages[reason]}
      onRetry={onRetry}
      isRetrying={isRetrying}
    />
  );
}
