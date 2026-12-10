import { z } from 'zod';

// Any origin will do: a path is safe when resolving it against one stays on
// it. The URL parser applies the browser's own rules, so backslashes and
// stripped tabs or newlines that turn `/\evil` into `//evil` are caught too.
const PLACEHOLDER_ORIGIN = 'https://return-path.invalid';

// Where login sends the User when they asked for no page in particular.
export const HOME_PATH = '/';

// Whether login may send the User to this path once they are in: only a path
// on this site, never another website. A path that resolves to `//…`, such as
// `/.//evil`, is rejected too, since navigating to it reads as another host.
export function isSafeReturnPath(path: string) {
  const url = URL.parse(path, PLACEHOLDER_ORIGIN);
  return (
    path.startsWith('/') &&
    url?.origin === PLACEHOLDER_ORIGIN &&
    !url.pathname.startsWith('//')
  );
}

// Where login sends the User once they are in: the page they asked for before
// being sent to log in. An unsafe one is dropped, so login goes home instead.
export const loginSearchSchema = z.object({
  returnPath: z.string().refine(isSafeReturnPath).optional().catch(undefined),
});

type LoginSearch = z.infer<typeof loginSearchSchema>;

// The login search for a User sent to log in from the page at this href:
// none for home with no query string, where login goes anyway.
export function loginSearchFor(requestedHref: string): LoginSearch {
  return requestedHref === HOME_PATH ? {} : { returnPath: requestedHref };
}
