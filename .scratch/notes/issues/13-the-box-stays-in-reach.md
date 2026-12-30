# 13: The box for a new Note stays in reach

**What to build:** A "New note" button beside the **Notes** heading leads to the box below them, and after saving a **Note** the box is still on screen for the next one.

**Blocked by:** 12 (Room to write a long Note)

**Status:** done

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

- [x] The button as decided, in both themes; at 350px it fits beside "Notes (12)"
- [x] The box is in view after one save and after several in a row, by mouse and with Ctrl/Cmd+Enter, after a long **Note**, and when part of it was out of view at the save
- [x] What the sticky header covers doesn't count as in view
- [x] The new card's animation stays as the design spec's "Cards added to or removed from a stack" says
- [x] Both specs say so
- [x] Browser tests: the button puts the focus in the box and the box in the window; with none there is no button; after two saves "Add note" is in the window, at 1280×800 and 350×740

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through. The critique called the button "Add note". It got another label while planning, because the button that saves has that name.

Compared with the written rules before coding (Claude, 2026-12-30): no conflicts beyond the rules the ticket names. Opened:

- `.scratch/design/spec.md`: whole, for "Section", "Button", "Textarea", "Empty state", "Cards added to or removed from a stack", "Room for a finger" and "Links".
- `.scratch/notes/spec.md`: whole, for "Composer (adding)", "Toasts and sessions" and "Testing Decisions".
- `docs/ui-behaviour.md`: "Modals", "Forms" and "Loading" (a button gets the focus back unless something else has taken it).
- `CODING_STANDARDS.md`: whole. No `z-index`, sticky or fixed position, `isolation` or `view-transition-name` changes.
- ADR 0001 to 0004 and `GLOSSARY.md` weren't opened: no feature boundary, request, library or term changes.

No request is added or changed, so there is no "Failure outcomes" table.

Chosen by Claude while implementing, during a run without the **User**:

- A **User** who has gone elsewhere while the **Note** saves (scrolled the box out of view, or moved the focus to or pressed something outside it) keeps the focus too, not only the place on the page. `notes/02` gave the box the focus after every save, which here would put the next key press in a box that is off the screen or was left on purpose. When they only scrolled after pressing "Add note", that button gets the focus back (`docs/ui-behaviour.md`, "Loading").
- While the **Note** saves, only a scroll up that takes part of the box out of view counts as scrolling away, not a scroll towards it. While the new card unfolds, any scroll up does, so the page never works against a scroll. Pressing "New note" meanwhile counts as coming back.
- After a save the box follows the unfolding card at once, frame by frame, with no smooth scroll of its own. Once it is at the bottom of the window it stands still while the cards move up.
- The heading's line is as tall as a button in every section, also while the **Notes** load.
- `npm run screenshot -- --fill "New note=…"` types into the box, although the button now has the same name.
- After a **Note** is deleted by keyboard the focus is on the heading, and the next Tab, while others are left, now goes to "New note", the first control after it (`notes/09`), instead of the first **Note**'s buttons.
- Not tried on a phone with its on-screen keyboard open.

Added at the **User**'s request (2026-12-30), beside this ticket: "Back to the list" took a press on its whole row. The link was stretched by the page's grid, so the shared standalone link is now as wide as its icon and text everywhere. The error screen's "Go to the home page" was centred and is unchanged.
