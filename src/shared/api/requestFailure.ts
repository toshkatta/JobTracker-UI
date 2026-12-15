// A query function fails by throwing. The reason rides on the error, so an
// error state can say the server couldn't be reached.
export type RequestFailureReason = 'unreachable' | 'failed';

export function createRequestFailure({
  reason,
  description,
}: {
  reason: RequestFailureReason;
  // Which request failed and how, for the error screen's development hint.
  description: string;
}): Error {
  return new Error(description, { cause: reason });
}

export function getRequestFailureReason(error: unknown): RequestFailureReason {
  return error instanceof Error && error.cause === 'unreachable'
    ? 'unreachable'
    : 'failed';
}
