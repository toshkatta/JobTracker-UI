# 23: "Back to the list" returns to the same place

**What to build:** "Back to the list" brings the **User** back to where they had scrolled, as the browser's back button does.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Today

Tried at 350px (2026-12-29): with the list scrolled to 1500px and a card opened, the browser's back returned to 1500px and "Back to the list" to the top. After a reload of the detail page, the browser's back goes to the top too. The list view, with its filters, sort and page, is already restored.

## Acceptance criteria

- [ ] After opening a **Job Application** from the list, "Back to the list" shows the same view at the same scroll position, also after editing it or changing its **Notes**
- [ ] Opened any other way (a link, a new tab, or just created), and after a reload of the detail page, the link leads to the list at the top, as today
- [ ] When the list has to load again first, the position is restored once its cards are there; a list that has become shorter stops at its end
- [ ] Deleting a **Job Application** still leads to the list's default view, at the top
- [ ] With unsaved changes, the link still asks first; "Keep editing" stays, and a later "Back to the list" still returns to the same place
- [ ] Opening the link in a new tab still works
- [ ] The job-applications spec, "Detail page", says so
- [ ] Route-level browser tests (MSW): the same scroll position after the link; the top when there was no list before; the top after a delete

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one.

No new kind of request: the list loads and fails as on any return to it (`.scratch/job-applications/spec.md`, "List data").

Chosen while planning: a reload of the detail page forgets the position, as it does today for the browser's own back.

How the position is kept is left to the implementer. If the link goes back in history instead of adding an entry, the spec says so too.
