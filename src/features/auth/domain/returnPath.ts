import { z } from 'zod';

// A path is safe when resolving it against any origin stays on it. The URL
// parser also catches `/\evil` and stripped tabs that make `//evil`.
const PLACEHOLDER_ORIGIN = 'https://return-path.invalid';

export const HOME_PATH = '/';

// A path resolving to `//…`, such as `/.//evil`, navigates to another host.
export function isSafeReturnPath(path: string) {
  const url = URL.parse(path, PLACEHOLDER_ORIGIN);
  return (
    path.startsWith('/') &&
    url?.origin === PLACEHOLDER_ORIGIN &&
    !url.pathname.startsWith('//')
  );
}

// The search of login and register. An unsafe return path is dropped, so the
// User goes home instead.
export const returnPathSearchSchema = z.object({
  returnPath: z.string().refine(isSafeReturnPath).optional().catch(undefined),
});

type ReturnPathSearch = z.infer<typeof returnPathSearchSchema>;

export function loginSearchFor(requestedHref: string): ReturnPathSearch {
  return requestedHref === HOME_PATH ? {} : { returnPath: requestedHref };
}
