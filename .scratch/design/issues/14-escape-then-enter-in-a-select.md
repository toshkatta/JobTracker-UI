# 14: Escape really cancels a select

**What to build:** Once Escape has started closing a select's list, no key changes the value until the list has gone, so the **User** never gets an option they have just turned down.

**Blocked by:** None (can start immediately)

**Status:** done

## Today

Tried in the running app (2026-12-30). Each time the list was opened with ↓ and closed with Escape. Before an Enter or a Space, ↓ had moved to the next option:

| Select | Key after Escape | Result |
| ------ | ---------------- | ------ |
| "Sort by" | Enter after 0, 50 and 100 ms | the highlighted option is picked and the list sorted by it |
| "Sort by" | "p" after 0 and 150 ms | "Position" is picked |
| **Status** in "New job application" | Enter or Space at once | the highlighted **Status** is picked |
| "Sort by" | "p" 0, 60 and 150 ms after picking "Company", instead of after Escape | "Position" replaces it |
| Both | Enter after 400 ms | the list opens again, nothing is picked |

The focus stays in the list until it has collapsed (`--duration-popup`, 300 ms), so the key still reaches it. In the form the wrong **Status** can then be saved. The multi-select had the same bug and lost it in `job-applications/22`.

Held for 1.2 s, Enter in "Sort by" never reopened the list: not after a pick, nor after Escape, where it picked the highlighted option. Held from opening, it closed the list again with the same value.

## Decisions

- From when the list starts closing until it has gone, no key changes the value: not Enter, Space or a typed letter, and whatever closed the list. The multi-select's rule, "Nothing applies once the list has started closing", holds for the select too.
- Once the list has gone, typing on the closed field picks a match, as today: "sal" on "Sort by" gives "Salary" (run, 2026-12-30). A guard that refuses every change while the list isn't open would break this.
- A held Enter stays as today, except that after Escape it picks nothing.
- The fix is in the shared `Select`, so "Sort by", the **Status** of the create and edit form and the style guide get it.

## Written rules this changes

- `.scratch/design/spec.md`, "Select": its keyboard, and its line under "Testing Decisions".

## Acceptance criteria

- [x] Enter, Space and a typed letter right after Escape leave the value as it was, in "Sort by" and in a form's **Status**, and the list ends up closed
- [x] After an option is picked, a letter typed while the list closes keeps the picked option
- [x] Enter held down after Escape picks nothing and doesn't open the list again
- [x] The same with reduced motion, where the list only fades
- [x] Picking with Enter, Space, a click and a tap still works, and so does typing on the closed field once the list has gone
- [x] After Escape the focus is back on the field, as today, and Enter then opens the list again
- [x] The design spec says so
- [x] Browser tests, on the style guide's select: Escape followed by Enter, by Space and by a letter keeps the value, and so does a letter after a pick; typing on the closed field picks a match. The tests hold the list closing with `holdClosing`, on the popup around the listbox, which `sortList.getPopup` in `filterChangeMotion.test.tsx` finds today
- [x] Browser test, on the list: Escape then Enter in "Sort by" leaves the URL as it was and asks for no new list

## Comments

Found by a reviewer during `job-applications/22`, which left it out because it is about another control. The **User** asked for this ticket (2026-12-30). It sends no new kind of request, so it has no "Failure outcomes" table.

Chosen by Claude while planning: Space and typed letters count too, and closing in any other way as well as with Escape.

Compared with the written rules before coding (Claude, 2026-12-30): no conflicts beyond the lines the ticket names. Opened:

- `.scratch/design/spec.md`: "Focus and states", "Motion" ("Select list"), "Select", "Multi-select" and "Testing Decisions".
- `docs/ui-behaviour.md`: all of it. "Modals" (Escape closes the topmost popup only) and "Forms" (a popup's own keys, held down and right after Escape) apply.
- `CODING_STANDARDS.md`: all of it. No `z-index`, sticky or fixed position, `isolation` or `view-transition-name` is added.
- `.scratch/job-applications/spec.md`: only its lines about sorting. Nothing there says what a key does in the "Sort by" list.
- ADR 0004: the select stays Base UI's; it only ignores what Base UI reports while the list closes.
- `GLOSSARY.md`: searched for the terms used; none changes. ADR 0001 to 0003 weren't opened: no feature boundary, session or request changes.

Run in the running app after the change (2026-12-30), with and without reduced motion: every key and delay in the table's Escape and pick rows keeps the value in "Sort by", and Enter, Space and a letter at once after Escape do in the create form's **Status**. An Enter held after Escape picks nothing and opens nothing in either. Picking with Enter, Space, a click and a tap works, and "sal" on the closed "Sort by" gives "Salary".

"Today" is wrong about the held Enter, which was judged by how the list ended up. Recorded over 1.5 s on the style guide's select, with picks while closing already refused, a held Enter opened the list again about every 170 ms, picked the option it opened on and closed it, after Escape and after a pick alike. The select's field now ignores a repeated Enter, as the multi-select's does. Held from opening, Enter still opens the list once and closes it once with the same value (run after the change).

The **User** agreed (2026-12-30) that this also stops the reopening after a pick, though "Decisions" says a held Enter stays as today except after Escape: "Today" describes a list that never reopens after a pick.

A click or a tap on a list that is closing does nothing, before this change too: Base UI lets no press reach it (run on the style guide's select: a click where "Small" was, right after Escape, landed on the page behind).
