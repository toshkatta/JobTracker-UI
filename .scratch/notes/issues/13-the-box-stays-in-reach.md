# 13: The box for a new Note stays in reach

**What to build:** A "New note" button beside the **Notes** heading leads to the box below them, and after saving a **Note** the box is still on screen for the next one.

**Blocked by:** 12 (Room to write a long Note)

**Status:** ready-for-agent

## Today

Measured in the running app (2026-12-30):

- The box comes after every **Note**. With three short ones it starts at 1092px in a 740px phone window, with nine at 3548px.
- After "Add note" the new card unfolds above the box and pushes it down. Scrolled to the bottom at 1280×800, the button went from 709–747 to 825–863, below the window; at 350×740 from 649–687 to 813–851. Typing the next **Note** didn't bring it back.

## Decisions

- **The button**: secondary, with the `Plus` icon and the label "New note", the box's own name; "Add note" is already the button that saves. At the end of the heading's line.
- It shows whenever there is at least one **Note**, at every width. Without any, the box is right there.
- Pressing it scrolls the box and its "Add note" button into view and puts the focus in the box. The scroll is smooth, or at once with reduced motion. A draft in the box stays.
- The heading's line is as tall with the button as without it, so nothing moves when it comes or goes.
- **After saving**: the whole box, its button included, is brought into view and kept there while the new card unfolds and the emptied box shrinks. When the window is too short for all of it, the text field wins. A **User** who has scrolled away or left the box meanwhile isn't scrolled back.

## Written rules this changes

- `.scratch/notes/spec.md`, "Composer (adding)": it stays at the end of the list, and gets this button.
- `.scratch/design/spec.md`, "Section": its heading can have an action.

## Acceptance criteria

- [ ] The button as decided, in both themes; at 350px it fits beside "Notes (12)"
- [ ] The box is in view after one save and after several in a row, by mouse and with Ctrl/Cmd+Enter, after a long **Note**, and when part of it was out of view at the save
- [ ] What the sticky header covers doesn't count as in view
- [ ] The new card's animation stays as the design spec's "Cards added to or removed from a stack" says
- [ ] Both specs say so
- [ ] Browser tests: the button puts the focus in the box and the box in the window; with none there is no button; after two saves "Add note" is in the window, at 1280×800 and 350×740

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through. The critique called the button "Add note". It got another label while planning, because the button that saves has that name.
