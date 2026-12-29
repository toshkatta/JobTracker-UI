# 24: Show on its card that a Job Application has an important Note

**What to build:** A card whose **Job Application** has an important **Note** shows a small flag after the company's name, so the **User** finds it without filtering.

**Blocked by:** 17 (Cards in a row line up). Also waits for the API: every **Job Application** in a list says whether it has an important **Note**, which its docs don't offer yet (2026-12-29)

**Status:** needs-info

## Decisions

- The `Flag` icon the important **Notes** have, 16px in the accent tone, after the company's name. It wraps with the name's last word, never alone onto a new line.
- It isn't a control: the card stays one link. Hovering it shows the tooltip "Has an important note", the filter's words, which are also its text for screen readers.
- On a touch screen the flag has no tooltip.
- On return to the list, a card may show the old flag until the list has reloaded, as its other details do after an edit elsewhere.
- The detail page doesn't get it: its **Notes** show their own badges.

## Written rules this changes

- `.scratch/design/spec.md`, story 14: icons support text and never replace it. This one stands alone, with a tooltip. "Icons", "Tooltip" (only icon-only buttons and cut-off text have one) and "Summary card" too.
- `.scratch/job-applications/spec.md`, "Cards": what a card shows.

## Acceptance criteria

- [ ] The API types are regenerated and the flag comes from the list's own answer, with no request per card
- [ ] The flag as decided, in both themes, with a long company name at 350px too
- [ ] After a **Note** is added, edited, flagged, unflagged or deleted, the list shows the right flag once it has reloaded. A **Note** request answered after the **User** is back on the list reloads the list again
- [ ] The notes feature doesn't import from job-applications, which already imports it: the page that shows the **Notes** passes in what reloads the lists
- [ ] When that reload fails, the cards already loaded stay, as for any background reload
- [ ] Both specs say so
- [ ] Route-level browser tests (MSW): a card with and one without; marking a **Note** important on the detail page and going back shows the flag, also when its request is answered only after the list has loaded

## Failure outcomes

The **Note** requests themselves fail as today. New is when the list reloads: after a **Note** change is answered, as it already does after an edit (`.scratch/job-applications/spec.md`, "Cache").

| Request | No answer | Each status that matters | **User** leaves, presses again, or uses another control | "Log out" | Session expires | Logout in another tab | Same **User** logs in in another tab | Another **User** logs in in another tab | Toasts already on screen: which go, and when |
| ------- | --------- | ------------------------ | ------------------------------------------------------- | --------- | --------------- | --------------------- | ------------------------------------ | --------------------------------------- | -------------------------------------------- |
| `GET /api/job-applications` after a **Note** change | The cards stay, nothing is said, the next reload tries again (spec, "List data") | 5xx: as no answer | open question: run it as after an edit | open question: run it | open question: run it | open question: run it | open question: run it | open question: run it | open question: run it |

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one. They asked for the icon and saw it in a mockup (2026-12-29).

Set to `ready-for-agent` once the API offers the value and the table's open cells have been run.
