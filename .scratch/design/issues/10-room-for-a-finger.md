# 10: Controls big enough for a finger

**What to build:** On a touch screen buttons and fields are at least 44px tall, and a filter pill's ✕ is easy to hit without the pill growing.

**Blocked by:** `job-applications/19` (Filters together, Sort by last, and less toolbar on a phone), `job-applications/20` (Apply always within reach in the filters modal)

**Status:** ready-for-agent

## Today

Measured in the running app (2026-12-29): buttons are 38px tall and fields 42px, on a phone too; `job-applications/19` makes the toolbar's buttons 42px. A pill's ✕ is 18 × 18px, right beside the next pill.

## Decisions

- "Touch" is `pointer: coarse`, not a narrow window. With a mouse the sizes stay as they are.
- The ✕ keeps its look; only the area that takes the press grows: at least 24 × 24px with a mouse, and as tall as 44px on touch where the lines of pills leave room. It never covers another pill's.

## Written rules this changes

- `.scratch/design/spec.md`, "Button", "Text field", "Applied filters", and the header's one-line height (`--page-header-height`), which is worked out from an icon-only button's. "Testing Decisions" bars asserting a number of pixels, so the test compares sizes with and without touch.

## Acceptance criteria

- [ ] On touch every button and field that stands on its own is at least 44px tall, in the toolbar, the pager, the header, forms and modals. A button inside a field is as tall as the field allows; checkboxes, the calendar's days and a toast's close button stay as they are
- [ ] The header stays one line, and what sticks below it still sits right under it
- [ ] The ✕ as decided; a press between two pills never removes the wrong one, also when the pills wrap onto two lines
- [ ] Nothing newly wraps or gets cut off at 350px: the list with filters on, the filters modal, the create form, login and the detail page
- [ ] The design spec says so
- [ ] Browser tests: a press just outside the ✕'s icon removes that pill; a button and a field are taller in a test context with touch than in one without. All browser tests share one context today, so this needs one of its own

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one.
