# 19: Filters together, Sort by last, and less toolbar on a phone

**What to build:** The toolbar reads Search, **Status**, "More filters", then "Sort by" with its direction. Its controls are equally tall, and on a phone they take three rows at the full width instead of four at a fixed one.

**Blocked by:** None (can start immediately)

**Status:** done

## Today

Measured in the running app (2026-12-29):

- "Sort by" sits between the filters.
- Fields are 42px tall, "More filters" and the direction button 38px, so their tops are 4px lower.
- At 350px each field is 208px wide in a 318px column, and the first card starts 549px down. In a mockup of the layout below it starts at 487px.
- At 350px with two **Status** pills, "Clear filters" goes to a line of its own, where its padding makes it look indented. A shorter label wouldn't fit beside the pills either.
- At 320px the open **Status** list makes the page 342px wide.

## Written rules this changes

- `.scratch/job-applications/spec.md`, "Filters": the toolbar's order.
- `.scratch/design/spec.md`, "Toolbar and control group": fields are `--toolbar-field-width` wide; below 640px they fill their row. "More filters button": it is at the end of the toolbar; it now ends the filters, before "Sort by". "Applied filters": where "Clear filters" sits when it doesn't fit beside the pills.

## Acceptance criteria

- [x] The order is Search, **Status**, "More filters", "Sort by" and its direction button, on screen and with Tab, at every width
- [x] "More filters" and the direction button are as tall as the fields
- [x] Below 640px: Search alone at full width; **Status** and "More filters" on one row; "Sort by" and its direction on one row. "More filters · 4" and "2 statuses" still fit at 350px; at 320px nothing is cut off or runs off the page
- [x] "Clear filters" stays beside the pills where it fits, as today. On a line of its own its icon is in line with the start of the line above
- [x] The open **Status** list and its buttons stay inside a 320px window
- [x] A filter change still animates as in the design spec's "Filter changes"
- [x] The style guide shows the new order; both specs say so
- [x] Browser tests: the Tab order; at 350px the rows as above; at 320px the page doesn't scroll sideways with the **Status** list open

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one. They asked for "Sort by" at the end, and kept the direction button an icon and the alphabetical order of **Status** (2026-12-29).

Compared with the written rules before coding (Claude, 2026-12-30): no conflicts beyond the rules the ticket names. Opened:

- `.scratch/job-applications/spec.md`: story 78, "List URL state", "Filters" and "Sorting UI". The pills already follow the order **Status**, then the modal's filters, so it doesn't change.
- `.scratch/design/spec.md`: "Filter changes", "Layout" (the 640px breakpoint), "Button", "Select", "Multi-select", "More filters button", "Toolbar and control group" and "Applied filters". "Button" says nothing about a button's height.
- `docs/ui-behaviour.md`: "Modals" (a filter change while one is open) and "Forms". Neither changes.
- `CODING_STANDARDS.md`: "Structure", "Styling and accessibility" and "Tests". No `z-index`, position or `view-transition-name` changes.
- ADR 0001 and 0004 and `GLOSSARY.md` weren't opened: no feature boundary, Base UI use or term changes.

No request is added or changed, so there is no "Failure outcomes" table.

Chosen by Claude while implementing, during a run without the **User**:

- Below 640px "More filters" and the buttons in the **Status** list have less padding at their sides. That is what lets "All statuses" and "More filters · 4" share a row at 320px, and the open list fit the window. If a larger text size still makes them too wide, "More filters" goes to a row of its own instead of cutting text off.
- "Clear filters" has less padding at its sides at every width, so its focus outline isn't cut off at the window's edge once its icon is in line with the pills. Beside the pills, its icon and text are where they were.
- "More filters" keeps room for its count at every width. Now that "Sort by" comes after it, the count would have pushed "Sort by" up to 21px to the side at 1280px, against the design spec's "Applied filters" ("so the controls never move").
- Rows are 12px apart below 640px, which puts the first card at the mockup's 487px in a 350px window (2026-12-30).

With the text 25% larger, the buttons in the open **Status** list wrap, so it stays inside a 320px window too (2026-12-30).

The test that "Clear filters" stays beside the pills also passes on the old code, because that part is unchanged.
