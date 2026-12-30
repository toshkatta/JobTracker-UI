# 22: Search and Status by keyboard

**What to build:** Escape clears the search, and the **Status** list works with the arrow keys and Enter, as the "Sort by" list beside it does.

**Blocked by:** None (can start immediately)

**Status:** done

## Today

Tried in the running app (2026-12-29): Escape in the search box leaves its text. In the open **Status** list ↓ doesn't leave the first option, and Enter on a ticked option doesn't apply; ↓ on the closed **Status** field doesn't open it either, though it opens "Sort by". Reaching Apply takes Tab through the options left, Clear and Cancel.

## Written rules this changes

- `.scratch/job-applications/spec.md`, "Filters": the search's keys.
- `.scratch/design/spec.md`, "Multi-select": its keyboard. Escape still discards the draft.

## Acceptance criteria

- [ ] Escape in a search box with text does what the box's ✕ does; in an empty one it does nothing. Before the search has gone out, it empties the box and sends nothing
- [x] An Escape that ends an input method's composition doesn't clear the box
- [x] ↓ on the closed **Status** field opens its list
- [x] In the open **Status** list ↓ and ↑ move between the options, stopping at the first and the last; Space ticks; Enter on an option applies and closes the list. When nothing has been ticked or unticked since the list opened, it ticks that option first; otherwise it applies exactly what is ticked
- [x] With nothing changed, Enter on an option that is already ticked keeps it ticked, so the list closes with the same filter
- [x] Enter on Clear, Cancel or Apply presses that button, the arrows do nothing there, and Tab still reaches everything
- [x] The multi-select in the style guide does the same; both specs say so
- [x] Browser tests: Escape with and without text, checking the request; ticking two **Statuses** and applying them with the arrows, Space and Enter alone; ↓ and Enter alone apply the option they are on; Enter on Cancel applies nothing

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one.

The **User** agreed that Enter on an option, with nothing ticked or unticked yet, ticks it and applies, as "Sort by" picks the one it is on (2026-12-30). Otherwise ↓ and Enter would close the list with nothing changed.

Compared with the written rules before coding (Claude, 2026-12-30): no conflicts beyond the two rules the ticket names. Opened:

- `.scratch/job-applications/spec.md`: "Filters", "States" and "Testing Decisions".
- `.scratch/design/spec.md`: "Focus and states", "Select list", "Select", "Multi-select", "Checkbox" and "Testing Decisions".
- `docs/ui-behaviour.md`: "Modals" (Escape closes the topmost popup only, and a **User** can't reach the search box under a modal or an open list) and "Forms" (Enter; trying a field with a popup every way).
- `CODING_STANDARDS.md`: all of it. No `z-index`, sticky or fixed position, `isolation` or `view-transition-name` is added.
- ADR 0004: the list stays Base UI's popover with our `Checkbox`es; the arrows and Enter are our own code.
- `GLOSSARY.md`: read; no term changes. ADR 0001 to 0003 weren't opened: no feature boundary, session or request changes.

No kind of request is added or changed, so there is no "Failure outcomes" table.

Chosen by Claude while implementing, during a run without the **User**:

- Clear counts as unticking only when something was ticked. With nothing ticked it changes nothing, so Enter on an option still ticks that option first.
- Once the list has started closing, nothing in it applies. The focus stays in it until it has animated out, so Enter pressed straight after Escape applied the draft just thrown away. "Apply" did the same before this ticket.
- After a press on a plain part of the list, such as its edge, ↓ goes to the first option.
- An Enter held down after applying doesn't open the list again.
- An Enter still held down from opening the list applies nothing. Otherwise a long press would open the list and filter by the first **Status** at once.
- Enter that leaves the filter as it was starts at page 1, as pressing Apply without a change does.
- The option the arrows are on shows the checkbox's own focus outline, as with Tab; the row gets no highlight.

Open question for the **User**: with a search applied and more text typed after it but not searched for yet, should Escape send the request without a search at once? The first criterion's two sentences disagree there: the ✕ sends it (tried in the running app, 2026-12-30), and "before the search has gone out" sends nothing. Built as the ✕ does, because an empty box beside results still filtered by the old search would be wrong. The criterion stays unticked until the **User** has answered. With no search applied, nothing is sent.
