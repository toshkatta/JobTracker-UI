# 01: See my job applications on the home page

**What to build:** A logged-in **User** opens the home page and sees a table of their **Job Applications** (the first page), newest **Applied On** first: company, position, **Status**, **Applied On** and salary, with the total count. **Statuses** use the glossary names, dates read like "2 Dec 2026" and never shift by a day across time zones, salaries are grouped with aligned digits or clearly "not set". Loading, empty (with a "New job application" button that ticket 05 makes work) and error-with-retry states are covered. This replaces the home placeholder. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** None within this spec (needs auth done)
**Requires API:** the six statuses, `appliedOn`, `createdAt`, `updatedAt` and the `appliedOn,desc` default sort in the OpenAPI document (regenerate the API types once they exist)

**Status:** ready-for-agent

- [ ] The home route inside the protected layout renders a semantic table of the first page of **Job Applications** from the list endpoint, with the total count
- [ ] Pure domain functions for **Status** names, date-only parsing and formatting, timestamp formatting and salary formatting (including the missing case), with unit tests, including a test that a date doesn't shift across time zones
- [ ] Salary column uses tabular digits
- [ ] Loading state; empty state with a "New job application" button; error state with a retry that refetches
- [ ] Route-level browser tests (MSW, logged-in session) cover: rows rendered and formatted in the default order; total count; loading; empty; error then successful retry
