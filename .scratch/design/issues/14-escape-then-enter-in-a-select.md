# 14: Escape really cancels a select

**What to build:** Once Escape has started closing a select's list, no key changes the value until the list has gone, so the **User** never gets an option they have just turned down.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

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

- [ ] Enter, Space and a typed letter right after Escape leave the value as it was, in "Sort by" and in a form's **Status**, and the list ends up closed
- [ ] After an option is picked, a letter typed while the list closes keeps the picked option
- [ ] Enter held down after Escape picks nothing and doesn't open the list again
- [ ] The same with reduced motion, where the list only fades
- [ ] Picking with Enter, Space, a click and a tap still works, and so does typing on the closed field once the list has gone
- [ ] After Escape the focus is back on the field, as today, and Enter then opens the list again
- [ ] The design spec says so
- [ ] Browser tests, on the style guide's select: Escape followed by Enter, by Space and by a letter keeps the value, and so does a letter after a pick; typing on the closed field picks a match. The tests hold the list closing with `holdClosing`, on the popup around the listbox, which `sortList.getPopup` in `filterChangeMotion.test.tsx` finds today
- [ ] Browser test, on the list: Escape then Enter in "Sort by" leaves the URL as it was and asks for no new list

## Comments

Found by a reviewer during `job-applications/22`, which left it out because it is about another control. The **User** asked for this ticket (2026-12-30). It sends no new kind of request, so it has no "Failure outcomes" table.

Chosen by Claude while planning: Space and typed letters count too, and closing in any other way as well as with Escape.
