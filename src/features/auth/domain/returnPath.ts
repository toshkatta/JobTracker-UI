import { z } from 'zod';

// Any origin will do: a path is safe when resolving it against one stays on
// it. The URL parser applies the browser's own rules, so backslashes and
// stripped tabs or newlines that turn `/\evil` into `//evil` are caught too.
const PLACEHOLDER_ORIGIN = 'https://return-path.invalid';

// Whether login may send the User to this path once they are in: only a path
// on this site, never another website.
export function isSafeReturnPath(path: string) {
  return (
    path.startsWith('/') &&
    URL.parse(path, PLACEHOLDER_ORIGIN)?.origin === PLACEHOLDER_ORIGIN
  );
}

// Where login sends the User once they are in: the page they asked for before
// being sent to log in. An unsafe one is dropped, so login goes home instead.
export const loginSearchSchema = z.object({
  returnTo: z.string().refine(isSafeReturnPath).optional().catch(undefined),
});
