// A query function fails by throwing. The reason rides on the error, so an
// error state can say why, and a page can leave a record the API can't find.
export type RequestFailureReason = 'unreachable' | 'notFound' | 'failed';

// What a load error state can say; a record that isn't found leaves its page.
export type LoadFailureReason = Exclude<RequestFailureReason, 'notFound'>;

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

export function getLoadFailureReason(error: unknown): LoadFailureReason {
  return error instanceof Error && error.cause === 'unreachable'
    ? 'unreachable'
    : 'failed';
}

export function isNotFoundFailure(error: unknown): boolean {
  return error instanceof Error && error.cause === 'notFound';
}
