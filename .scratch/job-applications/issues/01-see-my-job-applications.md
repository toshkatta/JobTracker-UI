# 01: See my job applications on the home page

**What to build:** A logged-in **User** opens the home page and sees a table of their **Job Applications** (the first page), newest **Applied On** first: company, position, **Status**, **Applied On**, salary and last updated, with the total count. **Statuses** use the glossary names. Dates read like "2 Dec 2026", in the viewer's time zone (the API sends UTC instants). Salaries are grouped with aligned digits or clearly "not set". Loading (skeleton rows), empty (with a "New job application" button that ticket 05 makes work) and error-with-retry states are covered. This replaces the home placeholder. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** None within this spec (needs auth done)

**Status:** ready-for-agent

- [ ] The home route inside the protected layout renders a semantic table of the first page of **Job Applications** from the list endpoint (`content`, with the total from `page.totalElements`), including a last-updated column
- [ ] Pure domain functions (date-fns) for **Status** names, parsing API instants with `new Date(iso)` (up to microsecond precision; raw strings never compared), date (`d MMM yyyy`) and date-time (`d MMM yyyy, HH:mm`) formatting in the viewer's time zone, and salary formatting (including `null`), with unit tests run under at least two time zones
- [ ] Salary column uses tabular digits
- [ ] Loading shows skeleton rows in the table's shape on first load; empty state with a "New job application" button; error state with a retry (the shared `Button`, loading while refetching), never a toast
- [ ] MSW fixtures use UTC `…Z` instants and `salary: null` for a missing salary
- [ ] Route-level browser tests (MSW, logged-in session) cover: rows rendered and formatted in the default order; total count; loading; empty; error then successful retry
