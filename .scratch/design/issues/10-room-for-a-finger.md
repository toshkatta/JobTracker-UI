# 10: Controls big enough for a finger

**What to build:** On a touch screen buttons and fields are at least 44px tall, and a filter pill's ✕ is easy to hit without the pill growing.

**Blocked by:** `job-applications/19` (Filters together, Sort by last, and less toolbar on a phone), `job-applications/20` (Apply always within reach in the filters modal)

**Status:** done

## Today

Measured in the running app (2026-12-29): buttons are 38px tall and fields 42px, on a phone too; `job-applications/19` makes the toolbar's buttons 42px. A pill's ✕ is 18 × 18px, right beside the next pill.

## Decisions

- "Touch" is `pointer: coarse`, not a narrow window. With a mouse the sizes stay as they are.
- The ✕ keeps its look; only the area that takes the press grows: at least 24 × 24px with a mouse, and as tall as 44px on touch where the lines of pills leave room. It never covers another pill's.

## Written rules this changes

- `.scratch/design/spec.md`, "Button", "Text field", "Applied filters", and the header's one-line height (`--page-header-height`), which is worked out from an icon-only button's. "Testing Decisions" bars asserting a number of pixels, so the test compares sizes with and without touch.

## Acceptance criteria

- [x] On touch every button and field that stands on its own is at least 44px tall, in the toolbar, the pager, the header, forms and modals. A button inside a field is as tall as the field allows; checkboxes, the calendar's days and a toast's close button stay as they are
- [x] The header stays one line, and what sticks below it still sits right under it
- [x] The ✕ as decided; a press between two pills never removes the wrong one, also when the pills wrap onto two lines
- [x] Nothing newly wraps or gets cut off at 350px: the list with filters on, the filters modal, the create form, login and the detail page
- [x] The design spec says so
- [x] Browser tests: a press just outside the ✕'s icon removes that pill; a button and a field are taller in a test context with touch than in one without. All browser tests share one context today, so this needs one of its own

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one.

Compared with the written rules before coding (Claude, 2026-12-30): no conflicts beyond the rules the ticket names. Opened:

- `.scratch/design/spec.md`: "Focus and states", "Filter changes", "Layout" and "Shared building blocks" ("Button", the fields, "Multi-select", "Applied filters", "Pagination", "Text card", "Modal", "Drawer", "Date-time field"), and "Testing Decisions".
- `docs/ui-behaviour.md`: "Modals", "Forms" and "Loading". Nothing in it is about sizes.
- `CODING_STANDARDS.md`: "Structure", "Naming", "Styling and accessibility" and "Tests". No `z-index`, sticky or fixed position, `isolation` or `view-transition-name` changes.
- ADR 0001 to 0004 and `GLOSSARY.md` weren't opened: no feature boundary, request, library or term changes.

No request is added or changed, so there is no "Failure outcomes" table.

Chosen by Claude while implementing, during a run without the **User**:

- On touch each line of pills is 44px tall, 6px more than with a mouse, with "Clear filters" as tall as the line. So a ✕ is always pressed on the full 44px, also when the pills wrap, and two lines' areas meet halfway without overlapping. At the sides an area reaches halfway to the next pill, 36px wide in all, and covers the last few pixels of its own pill's text. The pills themselves don't grow.
- On touch the pager's buttons stand side by side without a gap. With the gap, "Page 1 of 3" wrapped onto two lines at 320px. Their icons are about as far apart as with a mouse.
- The calendar's arrows (32px tall) stay as they are, like its days. So do the options of an open list (40px tall): they are neither buttons nor fields. Links aren't changed either.
- The tests turn touch on for one test's page, instead of giving it a browser context of its own: the same button is then compared with itself, before and after, and touch goes off when the test ends.
- A modal's title is now worked out to be level with its close button, with a mouse too, where it was 1px higher.
