# 09: Search the list by company or position

**What to build:** A search box in the list's toolbar finds the **Job Applications** whose company or position contains what the **User** types, ignoring case. It searches once the **User** stops typing, or at once on Enter; the box's ✕ clears it and applies at once. The search lives in the URL like the rest of the list's view and shows in the box alone, with no pill in the applied-filters line. See the parent spec, `.scratch/job-applications/spec.md` (stories 74–75, "List URL state", "Filters").

**Blocked by:** 08 (Filter the list by several Statuses), `design/08` (A multi-select filter, removable filter pills and smooth filter changes)

**Status:** done

## The API

`GET /api/job-applications?q=…` returns the **Job Applications** whose company or position contains the text, ignoring case but not accents; `%` and `_` match themselves; surrounding spaces are ignored but count toward its limit of 100 characters (its OpenAPI document). Checked against the running API with the demo account (2026-12-15): `q=java` answers 3. A failed load keeps the list's existing failure outcome (the spec's "List data").

## Acceptance criteria

- [x] A search field first in the toolbar, labelled "Search", with a `Search` icon, the placeholder "Company or position", and a ✕ button named "Clear search" while it holds text. It is capped at 100 characters (`maxLength`)
- [x] 400 ms after the last keystroke the trimmed text is applied: into the URL as `q`, page 1; Enter applies it at once. The box keeps what was typed, spaces at the ends included, until Enter takes them out. An empty or spaces-only box means no search and is omitted. Applying the search already applied sends nothing and stays on its page. The ✕ clears the box and applies at once, focusing the box
- [x] A burst of typing is one history entry, however often it pauses: its first search adds the entry and later ones replace it, until the **User** leaves the box, presses Enter or the ✕, or changes something else
- [x] The box shows the applied search when the URL changes from elsewhere (back, a deep link, "Clear filters"), and text typed but not applied yet is replaced by it. Another change to the view (a **Status**, the sort, a page) takes that text along, and leaving the page forgets it, once another page has replaced the list
- [x] The list search schema reads `q`: trimmed, omitted when empty, cut to 100 characters when longer (a hand-edited link), and the request sends it as `q`. Unit tests for empty, spaces only, surrounding spaces, exactly 100 and 101 characters, and `%` and `_` kept as typed
- [x] The search gets no pill: the filled box shows it. The applied-filters line shows only for the other filters; its "Clear filters" clears the search too
- [x] The spec's "Filters" and the design spec's "Applied filters" say so
- [x] Route-level browser tests (MSW): typing and pressing Enter updates the URL and the request; typing alone does too after a pause, once and not for each letter; a space at the end survives it; a burst of typing is one step back, and a search typed after leaving the box another; changing the sort takes unapplied text along; opening a **Job Application** forgets it, one slow to load included; the ✕ clears both; a deep link with `q` fills the box and the request; no applied-filters line for a search alone; back restores the previous search in the box; filtered-empty with a search; the detail page's back link restores it
- [x] Playwright e2e: search for part of a company's name against the real backend and find that **Job Application**

## Comments

Decided with the **User** while planning the list's other filters (2026-12-15):

- One search box over company and position, using the API's `q`, rather than separate company and position fields: "yes to all of them".
- When it applies: Enter, with the box's ✕ clearing and applying at once, since applying after a pause in typing costs a request per pause: "yes to all of them".
- The pill's text in quotes: "yes". Dropped while implementing, below.

While implementing (2026-12-26):

- No pill for the search, which the ticket and both specs had: "the search should not appear as a chip in the filters, the filled input is enough".
- Checked against the running API: the limit of 100 counts code points (100 emoji are accepted, 101 refused), so chose to cut a longer link by code points. The box's `maxLength` counts an emoji as 2, so it is never looser than the API.
- A search means its text as typed, from the box or a link: "I think 1e3 should search for the string 1e3, same with true". The router's default JSON step read `?q=1e3` as `1000` and wrote a typed `1e3` as `?q=%221e3%22`, so the app's router now leaves it out, for every route; both write and read `?q=1e3`.
- Enter with an unchanged search, and the ✕ on text that was never applied, change nothing in the URL: "stay on the page".
- While a search loads, the box and the other filters stay enabled; the last search sent is the one shown, and a late answer to an earlier one doesn't replace it: "keep last search wins". Its test passed before any change for it: each search is its own query.
- "Company or position" was cut off in the toolbar's 12rem fields, so chose 13rem for all of them (`--toolbar-field-width`).

While reviewing the pull request (2026-12-26):

- The search applies on its own after a pause, which replaces "Enter" above: "can you make the input search automatically without the user hitting enter? but not on each keystroke, put a debounce on it". The 400 ms, one step back for a burst of typing, the untouched text and taking it along with another change were proposed to the **User**: "yes, build it on pull request 118".
- A page chosen before the pause is over opens page 1 of the new search, because the pages of the old results no longer apply: "yes".
- A search typed and then emptied by hand in one burst leaves a step back that changes nothing, which follows from one entry for a burst: "yes".
- The code review found two criteria not met, fixed since: a search still waiting took the **User** back from a **Job Application** that was slow to load, and a box left before its text was searched for didn't end the burst.
- Going back before a **Job Application** has opened, while its loading page hasn't replaced the list yet, keeps the typed text in the box, and the list then searches for it: the **User** never left the list. Asked whether to keep it: "yes go ahead".
