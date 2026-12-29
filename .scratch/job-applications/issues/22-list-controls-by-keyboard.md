# 22: Search and Status by keyboard

**What to build:** Escape clears the search, and the **Status** list works with the arrow keys and Enter, as the "Sort by" list beside it does.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Today

Tried in the running app (2026-12-29): Escape in the search box leaves its text. In the open **Status** list ↓ doesn't leave the first option, and Enter on a ticked option doesn't apply; ↓ on the closed **Status** field doesn't open it either, though it opens "Sort by". Reaching Apply takes Tab through the options left, Clear and Cancel.

## Written rules this changes

- `.scratch/job-applications/spec.md`, "Filters": the search's keys.
- `.scratch/design/spec.md`, "Multi-select": its keyboard. Escape still discards the draft.

## Acceptance criteria

- [ ] Escape in a search box with text does what the box's ✕ does; in an empty one it does nothing. Before the search has gone out, it empties the box and sends nothing
- [ ] An Escape that ends an input method's composition doesn't clear the box
- [ ] ↓ on the closed **Status** field opens its list
- [ ] In the open **Status** list ↓ and ↑ move between the options, stopping at the first and the last; Space ticks; Enter on an option applies and closes the list. When nothing has been ticked or unticked since the list opened, it ticks that option first; otherwise it applies exactly what is ticked
- [ ] With nothing changed, Enter on an option that is already ticked keeps it ticked, so the list closes with the same filter
- [ ] Enter on Clear, Cancel or Apply presses that button, the arrows do nothing there, and Tab still reaches everything
- [ ] The multi-select in the style guide does the same; both specs say so
- [ ] Browser tests: Escape with and without text, checking the request; ticking two **Statuses** and applying them with the arrows, Space and Enter alone; ↓ and Enter alone apply the option they are on; Enter on Cancel applies nothing

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one.

The **User** agreed that Enter on an option, with nothing ticked or unticked yet, ticks it and applies, as "Sort by" picks the one it is on (2026-12-30). Otherwise ↓ and Enter would close the list with nothing changed.
