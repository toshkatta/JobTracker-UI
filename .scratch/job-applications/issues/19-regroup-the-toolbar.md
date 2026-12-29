# 19: Filters together, Sort by last, and less toolbar on a phone

**What to build:** The toolbar reads Search, **Status**, "More filters", then "Sort by" with its direction. Its controls are equally tall, and on a phone they take three rows at the full width instead of four at a fixed one.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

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

- [ ] The order is Search, **Status**, "More filters", "Sort by" and its direction button, on screen and with Tab, at every width
- [ ] "More filters" and the direction button are as tall as the fields
- [ ] Below 640px: Search alone at full width; **Status** and "More filters" on one row; "Sort by" and its direction on one row. "More filters · 4" and "2 statuses" still fit at 350px; at 320px nothing is cut off or runs off the page
- [ ] "Clear filters" stays beside the pills where it fits, as today. On a line of its own its icon is in line with the start of the line above
- [ ] The open **Status** list and its buttons stay inside a 320px window
- [ ] A filter change still animates as in the design spec's "Filter changes"
- [ ] The style guide shows the new order; both specs say so
- [ ] Browser tests: the Tab order; at 350px the rows as above; at 320px the page doesn't scroll sideways with the **Status** list open

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one. They asked for "Sort by" at the end, and kept the direction button an icon and the alphabetical order of **Status** (2026-12-29).
