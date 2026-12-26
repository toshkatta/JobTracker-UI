# 10: Filter the list by when it was applied for, in a filters modal

**What to build:** A "More filters" button at the end of the list's toolbar opens a "Filters" modal, and its first filter is an **Applied On** range: a "From" and a "To" date and time, or a preset such as "Last 7 days". Apply narrows the list to the **Job Applications** applied for in that range. The range lives in the URL, a preset staying relative so a bookmark keeps meaning "the last 7 days", and shows as a pill. The modal itself isn't in the URL. See the parent spec, `.scratch/job-applications/spec.md` (stories 76–78, "List URL state", "Filters").

**Blocked by:** 09 (Search the list by company or position), `design/09` (A date-time range field, a "More filters" button and the filters modal's layout)

**Status:** done

## The API

`appliedOnFrom` (inclusive) and `appliedOnBefore` (exclusive) take ISO 8601 instants with an offset; a date alone is refused; a start after its end answers 400; equal ends are an empty range (its OpenAPI document). Checked against the running API with the demo account (2026-12-15): `appliedOnFrom=2026-11-01T00:00:00Z` answers 16. The UI never sends a start after its end (the form refuses one, and the schema drops one from a link), so the 400 isn't a failure outcome the **User** can reach; any failed load keeps the list's existing failure outcome.

## Acceptance criteria

- [x] The "More filters" button (`design/09`) at the end of the toolbar, counting the filters set behind it. It opens the "Filters" modal, whose open state lives in the list page, not the URL (`docs/ui-behaviour.md`, "Modals")
- [x] The modal's **Applied On** range field, with the presets "Last 7 days", "Last 30 days" and "Last 3 months". It opens holding what's applied; Apply puts the draft in the URL (page 1), and closes the modal; Clear empties the modal's fields only; Cancel and Escape close without asking
- [x] The list search schema reads `applied` (`last-7-days`, `last-30-days`, `last-3-months`) or `appliedFrom`/`appliedTo` (UTC instants to the minute, `2026-12-01T08:00Z`). An unknown preset or a malformed instant drops out; a "from" after its "to" drops both; a preset with dates keeps the preset. Unit tests for each, and for equal ends
- [x] The request: a preset sends `appliedOnFrom` as now minus 7 days, 30 days or 3 calendar months, to the minute, worked out when the list loads; custom ends send `appliedOnFrom` as "From" and `appliedOnBefore` as one minute after "To", so both ends are included to the minute. Unit tests for the conversions, run under two time zones
- [x] The applied-filters line shows an "Applied On:" pill, neutral tone: "1 Dec 2026, 09:00 – 10 Dec 2026, 17:00", "from 1 Dec 2026, 09:00", "until 10 Dec 2026, 17:00", or the preset's name, in the **User**'s time zone; its ✕ removes the range
- [x] Route-level browser tests (MSW): the button opens the modal, leaving the URL as it was; applying a range updates the URL and the request and closes the modal; Cancel changes neither; a preset sends the relative start (with a fixed clock) and its pill shows its name; a "To" before "From" keeps the modal open with the error; a deep link with a range renders that view; the pill's ✕ removes it; the button counts it; the detail page's back link restores it
- [x] Playwright e2e: filter by an **Applied On** range against the real backend and find a **Job Application** inside it

## Comments

Decided with the **User** while planning the list's other filters (2026-12-15):

- Where the controls go: Search, **Status** and Sort by in the toolbar, the rest behind "More filters": "yes to all of them". A modal rather than a popover: "yes".
- "I would like date and time in a date picker with 1 hour intervals." Both ends included to the minute: "yes".
- "we can add a few presets." Relative, stored by name, and these three: "yes to all of them".
- The modal was first planned in the URL ("we can keep the url param but also unify all modals behaviour so the current modal should also be there"); in `job-applications/05` the **User** dropped modal state from the URL for every modal: "drop it entirely and update the docs and tickets".
- Pill text: "yes but also include the time to the dates".

Left open by the ticket and the spec, and chosen while building (2026-12-26):

- "7 days" and "30 days" go back on the **User**'s calendar, as "3 months" does: the time of day stays the same when the clocks changed in between.
- After the ✕ of the last pill, focus goes to "More filters" when that pill was the range's.
- The URL shows a colon as it is, `08:00Z` rather than `08%3A00Z`, as the ticket writes it.

The **User**'s answers during the reviews (2026-12-26), each picked from options:

- Back, with the filters modal open, to another view of the list, where the modal stayed open holding the draft from the view before: "Close the modal".
- A click on a **Job Application**'s card in the moment the modal closes after Apply, where applying the filters cancelled opening it: "The card opens". The filters are then not applied, an exception to "Apply puts the draft in the URL".
- A search that goes out while the filters modal or the create modal is open, whose animation would draw the list over the modal: "Skip it", an exception to the design spec's "Filter changes", which now says so.

And during the review of the pull request, to two questions about the moment the modal closes after Apply:

- Back to another view of the list, which applied the filters to that view; should back win instead, as a click on a card does? "yes". The filters are then not applied.
- "New job application" pressed then: the filters are applied without the animation, as for a search. Is that right? "yes".

From the **User**, after trying it (2026-12-26): "the pause feels a little weird because removing the filter works faster than adding it". Until then, Apply waited for the modal to close before it changed the list. Now it changes the list at once, without the animation, which would draw the cards over the closing modal. So the filters are always applied, and a card or back pressed while the modal closes acts on the filtered list: the card opens, and back leads to the view before the filters. This replaces "The filters are then not applied" in the answers above. Asked, with that described, whether it feels right now: "I'd say it's better".
