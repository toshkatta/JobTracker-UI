# 21: Say what the list is showing

**What to build:** The line under the title says when the count is of matches only and never makes the page jump, and an empty list names the search that emptied it.

**Blocked by:** None (can start immediately)

**Status:** done

## Today

Seen in the running app (2026-12-29):

- With filters on, the line reads "8 job applications", as if that were all of them.
- The line is missing while the list first loads, after a failed load and when nothing matches, so the toolbar and cards move 22px (24px at 350px) when it comes or goes.
- A search for "zzzzqq" with no filter set answers "None of your job applications match these filters." and "Clear filters".
- A new **User** reads "You haven't added any job applications yet.", but not what adding one is good for.

## Decisions

| The list | Line under the title |
| -------- | -------------------- |
| Everything | "30 job applications", "1 job application", as today |
| A search or any filter is on | "8 matching job applications", "1 matching job application", "0 matching job applications" |
| Skeleton cards show (the first load, or after a view with no matches) | A skeleton line of the same height |
| Load failed | Empty, its height kept |
| No **Job Applications** at all | No line, as today: the page has no toolbar then |

| What is on when nothing matches | Message | Button |
| ------------------------------- | ------- | ------ |
| Only a search | No job applications match “zzzzqq”. | "Clear search" |
| Only filters | None of your job applications match these filters. | "Clear filters" |
| Both | No job applications match “zzzzqq” and these filters. | "Clear filters", which clears the search too, as today |

"Clear search" is a secondary button without an icon, as "Clear filters" is. The search box's ✕ has the same name, so a test finds each inside its own part of the page.

No new kind of request: the list loads and fails as after any filter change (`.scratch/job-applications/spec.md`, "List data").

The first empty state adds: "Add each one you apply for to keep track of its status and notes."

## Written rules this changes

- `.scratch/job-applications/spec.md`, "States": the filtered-empty message. `.scratch/design/spec.md`, "Page title note" and "Empty state" (one sentence).

## Acceptance criteria

- [x] The line and the messages as in the tables. The search is shown trimmed, as it was sent; one of 100 characters without a space wraps at 350px
- [x] While the next view loads, the dimmed line still belongs to the cards on screen
- [x] "Clear search" empties the box, shows the whole list and moves focus to the box
- [x] The toolbar doesn't move when the first load ends, fails, or a search goes to or from no matches
- [x] Both specs say so
- [x] Route-level browser tests (MSW): each row of both tables; the toolbar stays at the same height from the first load to the cards

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one. They agreed to the change; the exact sentences were written while planning (2026-12-29).

Compared with the written rules before coding (Claude, 2026-12-30): no conflicts beyond the rules the ticket names. Opened:

- `.scratch/job-applications/spec.md`: "List URL state", "Filters", "List data", "Cache", "Delete" and "States".
- `.scratch/design/spec.md`: "Filter changes", "Skeleton", "Applied filters", "Page title action", "Page title note" and "Empty state".
- `docs/ui-behaviour.md`: "Notifications" and "Loading". Data on screen stays, dimmed, while new data loads, and so does the line that counts it.
- `CODING_STANDARDS.md`: "TypeScript", "Styling and accessibility" and "Tests". No `z-index`, sticky or fixed position, `isolation` or `view-transition-name` is added.
- `GLOSSARY.md`: no term changes.
- ADR 0001 to 0004 weren't opened: no feature boundary, request or Base UI use changes.

No request is added or changed, so there is no "Failure outcomes" table.

Chosen by Claude while implementing, during a run without the **User**:

- "Add each one you apply for to keep track of its status and notes." stands under the first sentence, muted, as an optional second sentence of the shared empty state. The style guide shows it.
- "Clear search" keeps the sort, as the box's ✕ does, and starts at page 1.
- After "Try again" on a failed load, the error state stays, with its button loading, and the line stays empty. Before, the page went blank under the toolbar after a view with no matches, and showed the previous view's cards again after one with cards, though the spec has the error state replace them.
- A failed view that loads again on its own, as on switching back to the tab, still shows the previous view's cards, or skeletons, meanwhile, as today.
- An error that was tried again shows only for the view it belongs to, and only until that try, or a later load, ends. Otherwise it would have shown in place of the skeletons of a later search.
