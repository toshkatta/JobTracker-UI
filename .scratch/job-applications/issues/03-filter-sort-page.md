# 03: Filter, sort and page the list from the URL

**What to build:** A **User** narrows the list to one **Status**, sorts by any column in either direction, and moves through pages of 20, and every view lives in the URL: reload, bookmark or the back button bring it back exactly, the default view has a clean URL, and broken links still show something sensible. Coming back from a detail page restores the view they left. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** 01 (See my job applications on the home page), 02 (Open a job application's detail page)
**Requires API:** the six statuses, `appliedOn`, `createdAt`, `updatedAt` and the `appliedOn,desc` default sort in the OpenAPI document (regenerate the API types once they exist)

**Status:** ready-for-agent

- [ ] One Zod schema for the home route's search params (`status`, `sort`, 1-based `page`), invalid values falling back to defaults and defaults omitted from the URL; unit tests for defaults, fallbacks and page conversion to the API's 0-based page
- [ ] A **Status** filter with a clear action; changing filter or sort resets to page 1
- [ ] Column headers as sort controls: same column flips direction, a new column starts descending for **Applied On** and salary, ascending for text; the sorted column exposes its direction to assistive technology
- [ ] First, previous, next and last paging with "page X of Y"
- [ ] A page past the last one replaces the URL with the last page
- [ ] Previous rows stay visible while the next page loads
- [ ] Filtered-empty state with a clear-filter action
- [ ] The detail page's back link restores the list view the **User** came from, falling back to the default view
- [ ] Route-level browser tests (MSW) cover: filter, sort and page each update the URL and the request; a deep link renders that view; back restores the previous view; invalid params fall back; out-of-range page; filtered-empty; detail back link restores filter, sort and page
- [ ] Playwright e2e: filter by a **Status** against the real backend and find a matching **Job Application**
