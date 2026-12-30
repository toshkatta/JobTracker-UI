# 12: Room to write a long Note

**What to build:** The box for a **Note** grows with its text up to a limit, and says that Ctrl+Enter saves.

**Blocked by:** `job-applications/20` (Apply always within reach in the filters modal)

**Status:** done

## Today

Measured in the running app (2026-12-30): the box is about four lines tall in the composer and in the edit modal, whatever it holds. An 1,800-character **Note** is 928px of text in a box of 114px. Ctrl/Cmd+Enter saves, but nothing says so.

## Decisions

- The box starts as tall as today, grows with the text and stops at 40% of the window's height. Then it scrolls inside. In a mockup the edit modal's buttons stayed in view with a long **Note**, at 1280×800 and 350×740.
- It shrinks again when text is removed, never below its starting height.
- The drag handle goes: the box sizes itself, and a dragged box would stop growing.
- CSS alone (`field-sizing`). A browser without it keeps today's box, with its handle. The starting height is a minimum height of its own, because `field-sizing` ignores `rows`.
- While the box has the focus, "Ctrl+Enter to save" shows in small muted text, "⌘+Enter to save" on a Mac. It stands on a line of its own under the box, whose room is always kept, so nothing moves. Where there is no hover (`hover: none`, touch) there is neither the hint nor its room.

## Written rules this changes

- `.scratch/design/spec.md`, "Textarea": its height.
- `.scratch/notes/spec.md`, "Composer (adding)": the hint.

## Acceptance criteria

- [x] The box and the hint as decided, in the composer and in the edit modal, in both themes
- [x] Opening the edit modal on a long **Note** shows the box at its limit at once, with no jump
- [x] After "Add note" the emptied box is back at its starting height
- [x] The buttons stay in view in the edit modal in a 350×450 window (`job-applications/20`)
- [x] At 350px the hint, the remaining characters and an error are all readable at once
- [x] Both specs say so
- [x] Browser tests: a longer text makes the box taller, a very long one no taller than the limit, and removing it brings back the first height; the hint shows with the focus and goes without it

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through. They were worried that the box could get too tall, and agreed to the limit after seeing it in a mockup (2026-12-30).

The **User** decided that the drag handle goes (2026-12-30).

Compared with the written rules before coding (Claude, 2026-12-30): no conflicts beyond the rules the ticket names. Opened:

- `.scratch/design/spec.md`: "Type", "Spacing, shape and depth", "Focus and states", "Layout" ("Room for a finger"), "Shared building blocks" ("Text field", "Textarea", "Remaining characters", "Modal"), "Style guide page" and "Testing Decisions".
- `.scratch/notes/spec.md`: "Composer (adding)", "Editing" and "Testing Decisions".
- `docs/ui-behaviour.md`: "Modals" and "Forms". Ctrl/Cmd+Enter already submits a multi-line field.
- `CODING_STANDARDS.md`: "Structure", "Functional style" (one shared module owns a browser API), "Naming", "Styling and accessibility", "Tests" and "Comments". No `z-index`, sticky or fixed position, `isolation` or `view-transition-name` changes.
- ADR 0001 to 0004 and `GLOSSARY.md` weren't opened: no feature boundary, request, library or term changes.

No request is added or changed, so there is no "Failure outcomes" table.

Chosen by Claude while implementing, during a run without the **User**:

- The growing is built into the shared `Textarea`, so every textarea has it, the style guide's included. The hint is an option of it, which the composer and the edit modal turn on.
- The hint stands above an error, where a field's hint already stands.
- Unlike a field's hint, this one isn't linked to the box for screen readers: it would be read out on touch screens too, where it doesn't show.
- iPhones and iPads count as a Mac, for one with a keyboard and a trackpad. Not tried on one.
- In a 350×450 window (`job-applications/20`), the box at its limit leaves "Important" just below the fields' visible part while an error shows; it scrolls into view, and the buttons stay.
