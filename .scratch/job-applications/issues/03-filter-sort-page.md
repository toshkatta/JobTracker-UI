# 03: Filter, sort and page the list from the URL

**What to build:** A **User** narrows the list to one **Status**, sorts by any field in either direction, and moves through pages of 12, and every view lives in the URL: reload, bookmark or the back button bring it back exactly, the default view has a clean URL, and broken links still show something sensible. Coming back from a detail page restores the view they left. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** 01 (See my job applications on the home page), 02 (Open a job application's detail page), design/06 (A select whose list matches the design), design/07 (Tooltips on icon-only buttons)

**Status:** done

- [x] One Zod schema for the home route's search params (`status` as a lowercase slug such as `interview`, `sort` over `appliedOn`, `company`, `position`, `status`, `salary`, `updatedAt`, 1-based `page`), invalid values falling back to defaults and defaults omitted from the URL; a domain function maps slugs to API codes (`INTERVIEW`); unit tests for defaults, fallbacks, slugs and page conversion to the API's 0-based page
- [x] A **Status** filter with a clear action; changing filter or sort resets to page 1
- [x] A "Sort by" select (Applied On, Company, Position, **Status**, Salary, Last updated) and a direction toggle: an icon-only button named for what pressing it does ("Sort ascending" / "Sort descending"), which its tooltip shows; choosing a field starts it descending for **Applied On** and ascending for everything else (text, salary, last updated, so stalest first)
- [x] The query-options helper sends `sort` as a single `field,dir` value (`sort: ["salary,asc"]`), never field and direction as separate items
- [x] Accepted backend behaviour, noted in the UI code: **Status** sorts alphabetically by code; unset salaries come first when sorting salary descending
- [x] First, previous, next and last paging with "page X of Y"
- [x] A page past the last one replaces the URL with the last page; with no results (`totalPages: 0`) the URL is left alone
- [x] Previous cards stay visible, dimmed, with `aria-busy` on the grid while the next page loads; if that load fails, the list's error state and retry replace them and the URL keeps the new view; a failed background refetch of the view on screen changes nothing (spec, "List data")
- [x] Invalid params and out-of-range pages are corrected without a toast
- [x] Filtered-empty state with a clear-filter action
- [x] The detail page's back link restores the list view the **User** came from, falling back to the default view
- [x] Route-level browser tests (MSW) cover: filter, sort and page each update the URL and the request (asserting the single `field,dir` sort value and the status code sent for a slug); sorting by last updated starts ascending; the direction toggle flips the order and its name; no page replacement when there are no results; a deep link renders that view; back restores the previous view; invalid params fall back; out-of-range page; filtered-empty; detail back link restores filter, sort and page; moving to page 2 when its request answers 500 shows the error state in place of page 1's cards, with `page=2` still in the URL, and "Try again" loads page 2
- [x] Playwright e2e: filter by a **Status** against the real backend and find a matching **Job Application**

## Comments

- The URL holds the sort as two params, `sort` (the field) and `direction` (`asc`/`desc`). A missing `direction` means the field's starting direction, so choosing a field gives a clean `?sort=company`, and only a flipped order adds `direction`.
- The schema's output is the URL's own form, with each default `undefined`: the router lays a validated search over the one it was given, and TanStack Router types a search middleware by the schema's output, so a middleware couldn't drop the defaults. `toListView` fills them back in for the page. The router rewrites a link's URL to that form when the app starts, which is how invalid params and defaults get cleaned up without a toast.
- Required tests that passed before their own change: invalid params, back, the dimmed loading state, a failed page change, a failed background refetch and filtered-empty were built by earlier slices of this ticket. Dropping `keepPreviousData` fails the dimmed-loading test.
- Decided in review (2026-12-15): the Status filter's clear action moved from a ✕ beside the select into a line under the controls that lists the applied filters and ends with "Clear filters", so choosing a filter no longer shifts "Sort by". The count under the title dims while the next view loads, like the cards. Screen-reader announcement of the current sort direction is not a priority. Filtering by several Statuses is a new ticket, blocked on the API accepting several (today it uses only the first `status` it is sent).
