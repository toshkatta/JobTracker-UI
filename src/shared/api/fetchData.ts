import { createRequestFailure } from './requestFailure.ts';

type FetchDataOptions<Data> = {
  request: Promise<{ data?: Data; response: Response }>;
  // What is asked for, for the failure's description: `job application 1`.
  subject: string;
};

// What a query function returns: the data, or a thrown failure with its reason.
export async function fetchData<Data>({
  request,
  subject,
}: FetchDataOptions<Data>): Promise<Data> {
  // The request rejects only when no answer arrives at all.
  const answer = await request.catch(() => undefined);
  if (answer === undefined) {
    throw createRequestFailure({
      reason: 'unreachable',
      description: `The request for ${subject} got no answer`,
    });
  }
  const { data, response } = answer;
  if (response.status !== 200 || data === undefined) {
    throw createRequestFailure({
      reason: response.status === 404 ? 'notFound' : 'failed',
      description: `The request for ${subject} failed with status ${response.status}`,
    });
  }
  return data;
}
