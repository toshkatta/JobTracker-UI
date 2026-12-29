# 12: Room to write a long Note

**What to build:** The box for a **Note** grows with its text up to a limit, and says that Ctrl+Enter saves.

**Blocked by:** `job-applications/20` (Apply always within reach in the filters modal)

**Status:** ready-for-agent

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

- [ ] The box and the hint as decided, in the composer and in the edit modal, in both themes
- [ ] Opening the edit modal on a long **Note** shows the box at its limit at once, with no jump
- [ ] After "Add note" the emptied box is back at its starting height
- [ ] The buttons stay in view in the edit modal in a 350×450 window (`job-applications/20`)
- [ ] At 350px the hint, the remaining characters and an error are all readable at once
- [ ] Both specs say so
- [ ] Browser tests: a longer text makes the box taller, a very long one no taller than the limit, and removing it brings back the first height; the hint shows with the focus and goes without it

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through. They were worried that the box could get too tall, and agreed to the limit after seeing it in a mockup (2026-12-30).

The **User** decided that the drag handle goes (2026-12-30).
