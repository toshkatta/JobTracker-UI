# 02: Open a job application's detail page

**What to build:** From the list, a **User** opens any **Job Application** and sees its own page at its own URL: every field plus when it was created and when its details were last updated (labelled "Details updated", since **Note** activity doesn't move it), a link back to the list, and an empty area where **Notes** will go. A **Job Application** that doesn't exist or isn't theirs, or a mangled link whose id isn't a UUID, sends them to the list with a toast explaining it couldn't be found. An address that isn't part of the app sends them home with a "page doesn't exist" toast. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** 01 (See my job applications on the home page)

**Status:** done

- [x] Each card becomes the design's link card, the whole card linking to the detail route for that **Job Application**
- [x] The detail route shows company, position, **Status**, **Applied On** (date and time), salary, the created timestamp and the updated timestamp labelled "Details updated", using the domain formatting functions
- [x] Two columns at 1024px and above: a sticky details panel on the left (fields, timestamps, the actions later tickets add) and the region reserved for **Notes** on the right; stacked below 1024px
- [x] A link back to the list; the **Notes** region is empty for now
- [x] While loading, the shared spinner appears after about 300 ms
- [x] A 404 removes the detail query, replaces the URL with the default list view and shows the info toast "Couldn't find that job application. It may have been deleted.", skipping the unsaved-changes guard; other errors show an inline error state with a "Try again" button, saying "Couldn't load this job application.", or "Can't reach the server. Check your connection." when the request gets no answer
- [x] `$id` is validated as a UUID in the route's params; anything else redirects the same way without calling the API (the backend answers a malformed id with 400, not 404)
- [x] A URL that matches no route redirects home as `docs/ui-behaviour.md`, "Routing" says: replacing the URL, with the info toast "That page doesn't exist." (after login, for a logged-out visitor)
- [x] With the detail page mocked to throw in `pageCrash.test.tsx` (`CODING_STANDARDS.md`, "Tests"), the error screen shows inside the layout with "Go to the home page", and the link leads home (`app-shell/01` left this untested)
- [x] Route-level browser tests (MSW) cover: opening from the list; all fields shown; deep link to a detail URL; delayed spinner; a 404 redirects to the list with the toast and back doesn't return to it; a malformed id does the same and sends no request; an unknown URL redirects home with its toast; a 500 then a successful retry; a request with no answer shows the "Can't reach the server" text

## Comments

- Implemented on 2026-12-15. A router redirect (TanStack's `followRedirect`) always replaces the URL and ignores navigation blockers, so the not-found redirect is a forced navigation without passing `replace` itself.
- The UUID check of the route's params runs in its `beforeLoad`, beside the toast and redirect it triggers and before the loader asks the API, rather than in `params.parse`. The check accepts any 8-4-4-4-12 hex id in either case: the running API answers capitals and the nil UUID with 404, and only text that isn't a UUID with 400.
- The app no longer retries a 404 (`shouldRetryRequest`), so a missing **Job Application** leaves at once instead of after TanStack Query's three retries.
- The detail route's loader asks the API on every visit, even with a cached copy, so a **Job Application** deleted elsewhere since the last visit redirects instead of showing the stale copy (found in review).
- Browser tests run in `Europe/Sofia` (Playwright's `timezoneId`), so the detail page's times are known literals on every machine.
- `/style-guide` in a production build now goes through the same unknown-page redirect, settling the session first since it sits outside the session layout. Route tests run as a development build, so no test covers it.
- A 404 from a background refetch (the **User** switches back to the tab after the **Job Application** was deleted elsewhere) redirects too, with the same toast: the **User** chose this over keeping the stale page until the next visit (2026-12-15).
