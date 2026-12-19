# 08: Filter the list by several Statuses

**What to build:** A **User** narrows the list to any set of **Statuses** at once, say everything at **Interview** or **Offer**, instead of only one. The **Status** filter becomes the shared multi-select (tick, then Apply), each chosen **Status** shows as its own removable pill in the applied-filters line, and the choice lives in the URL like the rest of the list's view. See the parent spec, `.scratch/job-applications/spec.md`.

**Blocked by:** 03 (Filter, sort and page the list from the URL), `design/08` (A multi-select filter, removable filter pills and smooth filter changes)

**Status:** done

Requested by the **User** while reviewing 03 (2026-12-15).

## The API

`GET /api/job-applications` returns the **Job Applications** at any of the **Statuses** sent, as `status=INTERVIEW&status=OFFER` (its OpenAPI document; `npm run gen:api` makes `status` an array, which breaks today's one-code request until this ticket changes it). Checked against the running API with the demo account's 30 (2026-12-15): **Interview** 6, **Offer** 2, both 8; the same **Status** twice counts once; an empty `status=` filters nothing; an unknown code answers 400. A failed load keeps the list's existing failure outcome (the spec's "List data"): retries, then the error state with "Try again".

## Acceptance criteria

- [x] `schema.d.ts` regenerated from the API, and the request sends one `status` per chosen **Status**'s code (`status=INTERVIEW&status=OFFER`)
- [x] The list search schema holds a set of **Status** slugs as one comma-separated value, `?status=interview,offer`: written in lifecycle order (Applied, Interview, Offer, Accepted, Rejected, Withdrawn) so a view has one URL and one query key; an unknown slug drops out and the rest stay; a duplicate counts once; an empty value or none left means every **Status** and is omitted; all six stay as six. Today's `?status=interview` links open the same view. Unit tests for each of these, `,` and `interview,,offer` included
- [x] The **Status** filter is the shared `MultiSelect` (`design/08`), labelled "Status", reading "All statuses", the one name or "N statuses", each option with its badge icon; Apply puts the choice in the URL and resets to page 1, as one history entry
- [x] The applied-filters line shows a "Status:" group with one pill per chosen **Status**, in lifecycle order, in its tone and icon; a pill's ✕ removes only that **Status** (page 1); removing the last focuses the **Status** filter's trigger
- [x] The filtered-empty state says "None of your job applications match these filters." (the spec's story 19), with its "Clear filters" button
- [x] Route-level browser tests (MSW): applying two **Statuses** updates the URL and the request; ticking without Apply changes neither; a deep link with several renders that view (the trigger's count, a pill each, the request); an unknown slug among them drops out silently; a pill's ✕ removes only its **Status**; filtered-empty with several; the detail page's back link restores them
- [x] Playwright e2e: filter by two **Statuses** against the real backend and find a **Job Application** at each
- [x] The spec's story 4, "List URL state" and Out of Scope updated (done in the planning pull requests for this ticket)

## Comments

The **User**'s answers while planning (2026-12-15), to the questions this ticket was opened with:

- Scope, other filters the API now supports (text, date ranges, salary, important **Notes**) as separate tickets later: "yes".
- URL form, `?status=interview,offer` in lifecycle order: "yes".
- Ticking all six keeps all six: "yes".
- Trigger text, "N statuses" for several: "yes".
- Picking: "it should stay open but I don't like the immediate updates on click, it potentially leads to too many requests, we can have apply, cancel and clear buttons."
- Pills: "one pill per status, color matched to the status, each pill with an x button and a button next to the filters to clear all filters."
- The control and the pills as a design ticket first: "we are also adding buttons, should probably be a design spec." That is `design/08`, which also makes filter changes animate.
- Filtered-empty wording, generic so it outlives the other filters: accepted with "the rest are fine".

While implementing (2026-12-19):

- The ticket leaves open how the view holds the chosen **Statuses**; chose `statuses`, a list in lifecycle order that is empty for every **Status**, read from and written back to the URL's one `status` value.
- TanStack Router writes a comma in a search value as `%2C` (`?status=interview%2Coffer`). To get the ticket's `?status=interview,offer`, chose to give the router a `stringifySearch` that leaves commas as they are; a link with `%2C` still opens the same view.
- The ticket leaves open how an option shows "its badge icon"; the coding standards keep looks out of features, so chose a new shared building block, `ToneIcon` (a badge's icon alone, in its tone's text colour), added to the design spec and the style guide.
