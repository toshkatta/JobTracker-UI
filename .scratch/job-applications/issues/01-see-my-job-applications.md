# 01: See my job applications on the home page

**What to build:** A logged-in **User** opens the home page and sees their **Job Applications** as a grid of cards (the first page of 12), newest **Applied On** first: company, position, **Status**, **Applied On**, salary and last updated, with the total count. **Statuses** use the glossary names. Dates read like "2 Dec 2026", in the viewer's time zone (the API sends UTC instants). Salaries are shown in euros, grouped, or clearly "not set". Each **Status** is a badge with its own tone and icon. Loading (skeleton cards), empty (with a "New job application" button that ticket 05 makes work) and error-with-retry states are covered. This replaces the home placeholder. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** None within this spec (needs auth done)

**Status:** ready-for-agent

- [ ] The home route inside the protected layout renders the first page of 12 **Job Applications** from the list endpoint (`content`, with the total from `page.totalElements`) as a semantic list of cards in a 1-, 2- or 3-column grid: company, position, **Status** badge top-right, **Applied On**, salary and last updated
- [ ] Pure domain functions (date-fns) for **Status** names, tones and icons (the design spec's mapping), parsing API instants with `new Date(iso)` (up to microsecond precision; raw strings never compared), date (`d MMM yyyy`) and date-time (`d MMM yyyy, HH:mm`) formatting in the viewer's time zone, and salary formatting (including `null`), with unit tests run under at least two time zones
- [ ] Salary shown after a decorative `Euro` icon, with tabular digits and a visually hidden "€"
- [ ] Loading shows skeleton cards in the card's shape on first load; empty state with a "New job application" button; error state with a retry (the shared `Button`, loading while refetching), never a toast
- [ ] MSW fixtures use UTC `…Z` instants and `salary: null` for a missing salary
- [ ] Route-level browser tests (MSW, logged-in session) cover: cards rendered and formatted in the default order, with each **Status** badge named; total count; loading; empty; error then successful retry
