# 01: See my job applications on the home page

**What to build:** A logged-in **User** opens the home page and sees their **Job Applications** as a grid of cards (the first page of 12), newest **Applied On** first: company, position, **Status**, **Applied On**, salary and last updated, with the total count. **Statuses** use the glossary names. Dates read like "2 Dec 2026", in the viewer's time zone (the API sends UTC instants). Salaries are shown in euros, grouped, or clearly "not set". Each **Status** is a badge with its own tone and icon. Loading (skeleton cards), empty (with a "New job application" button that ticket 05 makes work) and error-with-retry states are covered. This replaces the home placeholder. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** None within this spec (needs auth done)

**Status:** done

- [x] The home route inside the protected layout renders the first page of 12 **Job Applications** from the list endpoint (`content`, with the total from `page.totalElements`) as a semantic list of cards in a 1-, 2- or 3-column grid: company, position, **Status** badge top-right, **Applied On**, salary and last updated
- [x] Pure domain functions (date-fns) for **Status** names, tones and icons (the design spec's mapping), parsing API instants with `new Date(iso)` (up to microsecond precision; raw strings never compared), date (`d MMM yyyy`) and date-time (`d MMM yyyy, HH:mm`) formatting in the viewer's time zone, and salary formatting (including `null`), with unit tests run under at least two time zones
- [x] Salary shown after a decorative `Euro` icon, with tabular digits and a visually hidden "€"; a salary of 0 shows "0", only `null` shows "not set"
- [x] Loading shows skeleton cards in the card's shape on first load; empty state with a "New job application" button; error state with a retry (the shared `Button` "Try again", loading while refetching), never a toast, saying "Couldn't load your job applications.", or "Can't reach the server. Check your connection." when the request gets no answer (`docs/ui-behaviour.md`, "Notifications"); a 401 is the auth middleware's (spec, "API contract used")
- [x] `src/routes/_session/_protected/pageCrash.test.tsx` mocks the module the home route now renders, so its crashing page still crashes (it mocked `@/features/home/index.ts`, which the list replaces); remove the home placeholder feature
- [x] MSW fixtures use UTC `…Z` instants and `salary: null` for a missing salary
- [x] Route-level browser tests (MSW, logged-in session) cover: cards rendered and formatted in the default order, with each **Status** badge named; a salary of 0 and a `null` salary; total count; loading; empty; a 500 then a successful retry, each text shown; a request with no answer (`Response.error()`) shows the "Can't reach the server" text

## Comments

- 2026-12-14: Failed loads keep TanStack Query's default automatic retries (3, waiting 1, 2 and 4 seconds), so a 500 or no answer shows the skeleton cards for about 7 seconds before the error state, and each "Try again" waits as long. The tests turn retries off, so they don't see the wait. The **User** chose the library's common default over turning retries off; recorded in the spec, "List data".
- 2026-12-14: The date functions (`parseInstant`, `formatDate`, `formatDateTime`) live in `src/shared/time/instants.ts` rather than the feature's domain: the **User** wants one date wrapper for the whole app, and it is the only module allowed to import date-fns (`jobtracker/wrapped-libraries`).
- 2026-12-14: Salaries use the fixed Bulgarian number format (`bg-BG`), not `en-GB`: "55 000" with a no-break space, and four digits ungrouped ("5000"). The **User** kept the one-fixed-locale rule and chose the locale; dates keep their fixed `d MMM yyyy` format.
