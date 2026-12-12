# 03: Filter, sort and page the list from the URL

**What to build:** A **User** narrows the list to one **Status**, sorts by any field in either direction, and moves through pages of 12, and every view lives in the URL: reload, bookmark or the back button bring it back exactly, the default view has a clean URL, and broken links still show something sensible. Coming back from a detail page restores the view they left. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** 01 (See my job applications on the home page), 02 (Open a job application's detail page), design/06 (A select whose list matches the design), design/07 (Tooltips on icon-only buttons)

**Status:** ready-for-agent

- [ ] One Zod schema for the home route's search params (`status` as a lowercase slug such as `interview`, `sort` over `appliedOn`, `company`, `position`, `status`, `salary`, `updatedAt`, 1-based `page`), invalid values falling back to defaults and defaults omitted from the URL; a domain function maps slugs to API codes (`INTERVIEW`); unit tests for defaults, fallbacks, slugs and page conversion to the API's 0-based page
- [ ] A **Status** filter with a clear action; changing filter or sort resets to page 1
- [ ] A "Sort by" select (Applied On, Company, Position, **Status**, Salary, Last updated) and a direction toggle: an icon-only button named for what pressing it does ("Sort ascending" / "Sort descending"), which its tooltip shows; choosing a field starts it descending for **Applied On** and ascending for everything else (text, salary, last updated, so stalest first)
- [ ] The query-options helper sends `sort` as a single `field,dir` value (`sort: ["salary,asc"]`), never field and direction as separate items
- [ ] Accepted backend behaviour, noted in the UI code: **Status** sorts alphabetically by code; unset salaries come first when sorting salary descending
- [ ] First, previous, next and last paging with "page X of Y"
- [ ] A page past the last one replaces the URL with the last page; with no results (`totalPages: 0`) the URL is left alone
- [ ] Previous cards stay visible, dimmed, with `aria-busy` on the grid while the next page loads; if that load fails, the list's error state and retry replace them and the URL keeps the new view; a failed background refetch of the view on screen changes nothing (spec, "List data")
- [ ] Invalid params and out-of-range pages are corrected without a toast
- [ ] Filtered-empty state with a clear-filter action
- [ ] The detail page's back link restores the list view the **User** came from, falling back to the default view
- [ ] Route-level browser tests (MSW) cover: filter, sort and page each update the URL and the request (asserting the single `field,dir` sort value and the status code sent for a slug); sorting by last updated starts ascending; the direction toggle flips the order and its name; no page replacement when there are no results; a deep link renders that view; back restores the previous view; invalid params fall back; out-of-range page; filtered-empty; detail back link restores filter, sort and page; moving to page 2 when its request answers 500 shows the error state in place of page 1's cards, with `page=2` still in the URL, and "Try again" loads page 2
- [ ] Playwright e2e: filter by a **Status** against the real backend and find a matching **Job Application**
