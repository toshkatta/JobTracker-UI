# 24: Show on its card that a Job Application has an important Note

**What to build:** A card whose **Job Application** has an important **Note** shows a small flag after the company's name, so the **User** finds it without filtering.

**Blocked by:** 17 (Cards in a row line up)

**Status:** done

## Decisions

- The `Flag` icon the important **Notes** have, 16px in the accent tone, after the company's name. It wraps with the name's last word, never alone onto a new line.
- It isn't a control: the card stays one link. Hovering it shows the tooltip "Has an important note", the filter's words, which are also its text for screen readers.
- On a touch screen the flag has no tooltip.
- On return to the list, a card may show the old flag until the list has reloaded, as its other details do after an edit elsewhere.
- The detail page doesn't get it: its **Notes** show their own badges.

## Written rules this changes

- `.scratch/design/spec.md`, story 14: icons support text and never replace it. This one stands alone, with a tooltip. "Icons", "Tooltip" (only icon-only buttons and cut-off text have one) and "Summary card" too.
- `.scratch/job-applications/spec.md`, "Cards": what a card shows. "Cache": what reloads the lists.
- Not named when the ticket was written (Claude): `CODING_STANDARDS.md`, "Styling and accessibility" (an icon beside text is `aria-hidden`), the design spec's "Tone icon", and the notes spec's "Cache" and "Out of Scope".

## Acceptance criteria

- [x] The flag comes from the list's own answer (`hasImportantNote`), with no request per card
- [x] The flag as decided, in both themes, with a long company name at 350px too
- [x] After a **Note** is added, edited, flagged, unflagged or deleted, the list shows the right flag once it has reloaded. A **Note** request answered after the **User** is back on the list reloads the list again
- [x] The notes feature doesn't import from job-applications, which already imports it: the page that shows the **Notes** passes in what reloads the lists
- [x] When that reload fails, the cards already loaded stay, as for any background reload
- [x] Both specs say so
- [x] Route-level browser tests (MSW): a card with and one without; marking a **Note** important on the detail page and going back shows the flag, also when its request is answered only after the list has loaded

## Failure outcomes

The **Note** requests themselves fail as today. New is when the list reloads: once the request for a **Note** change is over, answered or not, as it already does after a delete of a **Job Application** (`.scratch/job-applications/spec.md`, "Cache").

| Request | No answer | Each status that matters | **User** leaves, presses again, or uses another control | "Log out" | Session expires | Logout in another tab | Same **User** logs in in another tab | Another **User** logs in in another tab | Toasts already on screen: which go, and when |
| ------- | --------- | ------------------------ | ------------------------------------------------------- | --------- | --------------- | --------------------- | ------------------------------------ | --------------------------------------- | -------------------------------------------- |
| `GET /api/job-applications` after a **Note** change | The view's own cards stay, nothing is said, the next reload tries again. With none of its own yet (its first load, or a new sort, filter or page), "Couldn't load your job applications." with "Try again" (spec, "List data") | 5xx: as no answer. 401 with the refresh refused: "Session expires" | Leaves for a card's page: that page shows, and back on the list asks again. A new sort: its own cards show, and the late answer changes nothing. Switching back to the tab: no second request. "New job application": the form stays open and the cards change behind it | The login page. The late answer changes nothing, and no toast shows | The login page, with "Your session expired. Log in again." | The login page, with "You were logged out in another tab." The late answer changes nothing | The cards stay, and the answer replaces them, whether it comes before or after the tab knows who logged in | The cards stay until the tab knows who logged in, and the answer may still replace them. Then the other **User**'s list shows, and the late answer changes nothing | None: it raises none and dismisses none. When the session ends, every toast on screen goes at that moment, as today. Then the one about the session shows, except after "Log out", which has none |

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one. They asked for the icon and saw it in a mockup (2026-12-29).

The API offers the value since 2026-12-30: every **Job Application** has a `hasImportantNote`, and the types were regenerated in `job-applications/25`.

Set to `ready-for-agent` once the table's open cells have been run.

The open cells were run on 2026-12-30 (Claude, during a run without the **User**), with the list's reload held back in each case. First on `main`, with the reload that follows an edit of the **Job Application**. Then with a throwaway version that reloads the list when a **Note**'s flag is answered with the **User** already on the list, cancelling and asking again as the finished code does. Both did the same in every cell, so the table is what the app did, not a choice. Also run with the throwaway version, with the **Note** request itself still unanswered when the session changes:

- After "Log out", or a logout in another tab, its late answer sends no request.
- While the tab is finding out who logged in, the reload waits. The same **User**'s cards then reload; another **User** gets their own list.
- Answered once another **User**'s list is on screen, it reloads that list once more, as that **User**. Nothing of the first **User**'s shows.

Compared with the written rules before coding (Claude, 2026-12-30). Two conflicts the ticket didn't name, one found then and one only in the review. `CODING_STANDARDS.md` hid every icon beside text from screen readers, while the ticket gives this one its own words; the rule now has that exception (the one found in the review). And `.scratch/notes/spec.md`, "Out of Scope", ruled out an important-**Note** indicator on the list page. This ticket is that indicator, asked for later, so the older line gives way and was updated (Claude's reading; the **User** wasn't there to ask).

- `.scratch/job-applications/spec.md`: stories 2 and 81, "Cards", "List data", "Cache", "Delete", "API contract used", "Testing Decisions", "Out of Scope".
- `.scratch/design/spec.md`: stories 14 and 15, "Icons", "Badge tones", "Tooltip", "Tone icon", "Badge", "Card", "Card grid" and "Summary card".
- `.scratch/notes/spec.md`: "Important toggle", "Editing", "Deleting", "Toasts and sessions", "Cache" and "Out of Scope".
- `docs/ui-behaviour.md`: "Notifications" and "Loading". Its modals, forms and routing don't change.
- `CODING_STANDARDS.md`, `GLOSSARY.md` (**Note**, **Last Updated**), ADR 0001 (features reach each other through their index) and 0004 (the tooltip). ADRs 0002 and 0003 weren't opened: the session and the API's origin don't change.

Chosen by Claude while implementing, during a run without the **User**:

- The list reloads after a **Note** request that failed or got no answer too, as it does after a failed delete of a **Job Application**: only the answer may have been lost.
- A list still on its first load when a **Note** request is answered is asked for again, because its answer may be from before the change.
- A press on the flag opens the **Job Application**, as anywhere else on the card.
- When the company's last word and the flag don't fit on one line together, the word breaks and the flag stays with its last letter. The other way out is a flag alone on a line.

An edited **Note** reloads the lists like the others, but no test can fail without it: its modal can't be left while it saves, and the list always reloads when the **User** comes back to it. An added one can be answered on the list only after a delete of its **Job Application** that failed.

On a touch screen, holding or tapping the flag showed no tooltip (run in Chrome with touch emulated).
