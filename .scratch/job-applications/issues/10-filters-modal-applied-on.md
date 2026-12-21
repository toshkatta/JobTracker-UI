# 10: Filter the list by when it was applied for, in a filters modal

**What to build:** A "More filters" button at the end of the list's toolbar opens a "Filters" modal, and its first filter is an **Applied On** range: a "From" and a "To" date and time, or a preset such as "Last 7 days". Apply narrows the list to the **Job Applications** applied for in that range. The range lives in the URL, a preset staying relative so a bookmark keeps meaning "the last 7 days", and shows as a pill. The modal itself isn't in the URL. See the parent spec, `.scratch/job-applications/spec.md` (stories 76–78, "List URL state", "Filters").

**Blocked by:** 09 (Search the list by company or position), `design/09` (A date-time range field, a "More filters" button and the filters modal's layout)

**Status:** ready-for-agent

## The API

`appliedOnFrom` (inclusive) and `appliedOnBefore` (exclusive) take ISO 8601 instants with an offset; a date alone is refused; a start after its end answers 400; equal ends are an empty range (its OpenAPI document). Checked against the running API with the demo account (2026-12-15): `appliedOnFrom=2026-11-01T00:00:00Z` answers 16. The UI never sends a start after its end (the form refuses one, and the schema drops one from a link), so the 400 isn't a failure outcome the **User** can reach; any failed load keeps the list's existing failure outcome.

## Acceptance criteria

- [ ] The "More filters" button (`design/09`) at the end of the toolbar, counting the filters set behind it. It opens the "Filters" modal, whose open state lives in the list page, not the URL (`docs/ui-behaviour.md`, "Modals")
- [ ] The modal's **Applied On** range field, with the presets "Last 7 days", "Last 30 days" and "Last 3 months". It opens holding what's applied; Apply puts the draft in the URL (page 1), and closes the modal; Clear empties the modal's fields only; Cancel and Escape close without asking
- [ ] The list search schema reads `applied` (`last-7-days`, `last-30-days`, `last-3-months`) or `appliedFrom`/`appliedTo` (UTC instants to the minute, `2026-12-01T08:00Z`). An unknown preset or a malformed instant drops out; a "from" after its "to" drops both; a preset with dates keeps the preset. Unit tests for each, and for equal ends
- [ ] The request: a preset sends `appliedOnFrom` as now minus 7 days, 30 days or 3 calendar months, to the minute, worked out when the list loads; custom ends send `appliedOnFrom` as "From" and `appliedOnBefore` as one minute after "To", so both ends are included to the minute. Unit tests for the conversions, run under two time zones
- [ ] The applied-filters line shows an "Applied On:" pill, neutral tone: "1 Dec 2026, 09:00 – 10 Dec 2026, 17:00", "from 1 Dec 2026, 09:00", "until 10 Dec 2026, 17:00", or the preset's name, in the **User**'s time zone; its ✕ removes the range
- [ ] Route-level browser tests (MSW): the button opens the modal, leaving the URL as it was; applying a range updates the URL and the request and closes the modal; Cancel changes neither; a preset sends the relative start (with a fixed clock) and its pill shows its name; a "To" before "From" keeps the modal open with the error; a deep link with a range renders that view; the pill's ✕ removes it; the button counts it; the detail page's back link restores it
- [ ] Playwright e2e: filter by an **Applied On** range against the real backend and find a **Job Application** inside it

## Comments

Decided with the **User** while planning the list's other filters (2026-12-15):

- Where the controls go: Search, **Status** and Sort by in the toolbar, the rest behind "More filters": "yes to all of them". A modal rather than a popover: "yes".
- "I would like date and time in a date picker with 1 hour intervals." Both ends included to the minute: "yes".
- "we can add a few presets." Relative, stored by name, and these three: "yes to all of them".
- The modal was first planned in the URL ("we can keep the url param but also unify all modals behaviour so the current modal should also be there"); in `job-applications/05` the **User** dropped modal state from the URL for every modal: "drop it entirely and update the docs and tickets".
- Pill text: "yes but also include the time to the dates".
