# 09: Search the list by company or position

**What to build:** A search box in the list's toolbar finds the **Job Applications** whose company or position contains what the **User** types, ignoring case. Pressing Enter applies it; the box's ✕ clears it and applies at once. The search lives in the URL like the rest of the list's view and shows as a pill in the applied-filters line. See the parent spec, `.scratch/job-applications/spec.md` (stories 74–75, "List URL state", "Filters").

**Blocked by:** 08 (Filter the list by several Statuses), `design/08` (A multi-select filter, removable filter pills and smooth filter changes)

**Status:** ready-for-agent

## The API

`GET /api/job-applications?q=…` returns the **Job Applications** whose company or position contains the text, ignoring case but not accents; `%` and `_` match themselves; surrounding spaces are ignored but count toward its limit of 100 characters (its OpenAPI document). Checked against the running API with the demo account (2026-12-15): `q=java` answers 3. A failed load keeps the list's existing failure outcome (the spec's "List data").

## Acceptance criteria

- [ ] A search field first in the toolbar, labelled "Search", with a `Search` icon, the placeholder "Company or position", and a ✕ button named "Clear search" while it holds text. It is capped at 100 characters (`maxLength`)
- [ ] Enter applies the trimmed text: into the URL as `q`, page 1, one history entry; an empty or spaces-only box means no search and is omitted. Typing alone sends nothing. The ✕ clears the box and applies at once, focusing the box
- [ ] The box shows the applied search when the URL changes (back, a deep link, "Clear filters"), and text typed but not applied is replaced by it
- [ ] The list search schema reads `q`: trimmed, omitted when empty, cut to 100 characters when longer (a hand-edited link), and the request sends it as `q`. Unit tests for empty, spaces only, surrounding spaces, exactly 100 and 101 characters, and `%` and `_` kept as typed
- [ ] The applied-filters line shows a "Search:" pill with the text in quotes ("Search: “google”"), neutral tone, whose ✕ removes it and focuses the search box
- [ ] Route-level browser tests (MSW): typing and pressing Enter updates the URL and the request; typing without Enter changes neither; the ✕ clears both; a deep link with `q` fills the box and the request; the pill's ✕ removes it; back restores the previous search in the box; filtered-empty with a search; the detail page's back link restores it
- [ ] Playwright e2e: search for part of a company's name against the real backend and find that **Job Application**

## Comments

Decided with the **User** while planning the list's other filters (2026-12-15):

- One search box over company and position, using the API's `q`, rather than separate company and position fields: "yes to all of them".
- When it applies: Enter, with the box's ✕ clearing and applying at once, since applying after a pause in typing costs a request per pause: "yes to all of them".
- The pill's text in quotes: "yes".
