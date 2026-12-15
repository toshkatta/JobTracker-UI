# 08: Filter the list by several Statuses

**What to build:** A **User** narrows the list to any set of **Statuses** at once, say everything at **Interview** or **Offer**, instead of only one. The **Status** filter becomes a multi-select, each chosen **Status** shows in the applied-filters line, and the choice lives in the URL like the rest of the list's view. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** 03 (Filter, sort and page the list from the URL), and the API: `GET /api/job-applications` must return the **Job Applications** at any of several **Statuses** sent in one request, and document it in its OpenAPI document. Today it uses only the first `status` it is sent (`status=INTERVIEW&status=OFFER` answers the 6 at **Interview** and none at **Offer**) and answers `status=INTERVIEW,OFFER` with 400.

**Status:** needs-triage

Requested by the **User** while reviewing 03 (2026-12-15).

## Open questions

- How the API takes several statuses (repeated `status`, or one comma-separated value), and what it answers for an empty or unknown one: wait for its OpenAPI document, then regenerate `schema.d.ts`.
- The URL form: repeated `status=interview&status=offer`, or `status=interview,offer`. Either way, unknown slugs drop out and the rest stay, an empty set means every **Status**, and the slugs keep one order so equal views share a URL and a query key.
- The control: a multi-select building block on Base UI's select (`multiple`), with a check per option. Is the trigger's text with several chosen "Interview, Offer" or "2 statuses"? The design spec's Select needs a multi-select variant first (a `design/` ticket or a criterion here).
- Can each **Status** in the applied-filters line be removed on its own (a ✕ per pill), beside "Clear filters"?
- Filtered-empty text with several: "None of your job applications are at Interview or Offer."

## Acceptance criteria (draft)

- [ ] The list search schema holds a set of **Status** slugs, falling back per slug and omitting the empty set from the URL; unit tests for order, duplicates, unknown slugs and the empty set
- [ ] The request sends every chosen **Status**'s code the way the API documents
- [ ] The multi-select filter; changing it resets to page 1
- [ ] The applied-filters line names each chosen **Status**
- [ ] Route-level browser tests (MSW): choosing two **Statuses** updates the URL and the request; a deep link with several renders that view; an unknown slug among them drops out silently; filtered-empty with several; the detail back link restores them
- [ ] Playwright e2e: filter by two **Statuses** against the real backend and find a **Job Application** at each
- [x] The spec's story 4, "List URL state" and Out of Scope updated (done in the planning PR that adds this ticket)
