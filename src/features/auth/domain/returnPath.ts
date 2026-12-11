import { z } from 'zod';

// A path is safe when resolving it against any origin stays on it. The URL
// parser catches backslashes and stripped tabs that turn `/\evil` into
// `//evil`.
const PLACEHOLDER_ORIGIN = 'https://return-path.invalid';

export const HOME_PATH = '/';

// A path resolving to `//…`, such as `/.//evil`, would navigate to another
// host.
export function isSafeReturnPath(path: string) {
  const url = URL.parse(path, PLACEHOLDER_ORIGIN);
  return (
    path.startsWith('/') &&
    url?.origin === PLACEHOLDER_ORIGIN &&
    !url.pathname.startsWith('//')
  );
}

// An unsafe return path is dropped, so login goes home instead.
export const loginSearchSchema = z.object({
  returnPath: z.string().refine(isSafeReturnPath).optional().catch(undefined),
});

type LoginSearch = z.infer<typeof loginSearchSchema>;

export function loginSearchFor(requestedHref: string): LoginSearch {
  return requestedHref === HOME_PATH ? {} : { returnPath: requestedHref };
}
