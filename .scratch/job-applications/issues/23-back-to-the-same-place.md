# 23: "Back to the list" returns to the same place

**What to build:** "Back to the list" brings the **User** back to where they had scrolled, as the browser's back button does.

**Blocked by:** None (can start immediately)

**Status:** done

## Today

Tried at 350px (2026-12-29): with the list scrolled to 1500px and a card opened, the browser's back returned to 1500px and "Back to the list" to the top. After a reload of the detail page, the browser's back goes to the top too. The list view, with its filters, sort and page, is already restored.

## Acceptance criteria

- [x] After opening a **Job Application** from the list, "Back to the list" shows the same view at the same scroll position, also after editing it or changing its **Notes**
- [x] Opened any other way (a link, a new tab, or just created), and after a reload of the detail page, the link leads to the list at the top, as today
- [x] When the list has to load again first, the position is restored once its cards are there; a list that has become shorter stops at its end
- [x] Deleting a **Job Application** still leads to the list's default view, at the top
- [x] With unsaved changes, the link still asks first; "Keep editing" stays, and a later "Back to the list" still returns to the same place
- [x] Opening the link in a new tab still works
- [x] The job-applications spec, "Detail page", says so
- [x] Route-level browser tests (MSW): the same scroll position after the link; the top when there was no list before; the top after a delete

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one.

No new kind of request: the list loads and fails as on any return to it (`.scratch/job-applications/spec.md`, "List data").

Chosen while planning: a reload of the detail page forgets the position, as it does today for the browser's own back.

How the position is kept is left to the implementer. If the link goes back in history instead of adding an entry, the spec says so too.

Compared with the written rules before coding (Claude, 2026-12-30): no conflicts. Opened:

- `.scratch/job-applications/spec.md`: user story 39, "List data", "After mutations", "Detail page", "Not found", "Delete" and "Testing Decisions".
- `docs/ui-behaviour.md`: "Forms" (the unsaved-changes guard) and "Routing".
- `CODING_STANDARDS.md`: all of it. "Effects live at the edges" puts the page's scrolling in one shared module, `shared/page/scrollPosition.ts`. No `z-index`, sticky or fixed position, `isolation` or `view-transition-name` is added.
- `.scratch/design/spec.md`: searched for "scroll", "back" and "link"; only the link's look is there, which stays.
- ADR 0001: the position is in router state. Which history entries have used theirs is kept in the shared module that owns the page's scrolling, as `shared/ui/scrollLock.ts` keeps its count.
- `GLOSSARY.md` and ADR 0002 to 0004 weren't opened: no term, session, request or component library changes.

No kind of request is added or changed, so there is no "Failure outcomes" table. A list that fails to load again shows its error state at the top, and goes to the position once "Try again" brings the cards.

Chosen by Claude while implementing, during a run without the **User**:

- The link adds a history entry, as before, instead of going back in history: it stays a real link that opens in a new tab, and back from the list still returns to the detail page.
- The position is taken when the card is pressed. It is kept in the history entry together with when the page loaded, so an entry that outlives a reload no longer counts.
- Each return uses its position once. Going back or forward to that list later is left to the browser, which knows where the **User** was by then. Accepted: when that list's page turns out to be gone later, on the way back to it or while it is on screen, the last page left opens at the old position again (tried in the running app, 2026-12-30).
- When the page of the list the **User** came from no longer exists, the last page left opens at its end, or at the same position if it is long enough.

Required tests that pass before the change, because they guard what already worked: the top when there was no list before, and the top after a delete.
