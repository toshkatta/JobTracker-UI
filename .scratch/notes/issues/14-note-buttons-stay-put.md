# 14: A Note's buttons stay where they are on a phone

**What to build:** On a narrow screen a **Note**'s three buttons are always at the top right of its card, whether or not it is important.

**Blocked by:** None (can start immediately)

**Status:** done

## Today

Measured at 350px (2026-12-30): on an important **Note** the badge and the buttons wrap onto a second line and start at its left, so the buttons end 52px further left than on the other cards. Pressing "Mark as important" moved the button from under the finger, from (207, 544) to (155, 568), and once more when "· updated …" appeared.

## Decisions

- The buttons stay at the end of the card's first line. The date wraps beside them, and when the badge doesn't fit there, it goes on a line of its own under the date.
- On wide cards nothing changes.

## Written rules this changes

- `.scratch/design/spec.md`, "Text card and card stack": where the badge and the buttons sit when the card is narrow.

## Acceptance criteria

- [x] On cards with and without the badge, and with and without "updated", the buttons are at the same place from the card's top right corner, at 350px and at 320px
- [x] Marking and unmarking a **Note** doesn't move its buttons; the text below slides as the badge's line comes and goes, and with reduced motion moves in one step, as the badge comes or once it has faded out
- [x] The badge still animates as the design spec's "Badge that comes and goes" says
- [x] The style guide shows a narrow card; the design spec says so
- [x] Browser test at 350px: the toggle is at the same place before and after it is pressed, and after the answer

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through.

Compared with the written rules before coding (Claude, 2026-12-30): no conflicts beyond the rule the ticket names. "Badge that comes and goes" in the design spec's "Motion" gains the slide of the badge's line, which the acceptance criteria ask for. Opened:

- `.scratch/design/spec.md`: "Spacing, shape and depth", "Motion", "Layout" ("Room for a finger"), "Shared building blocks" ("Button", "Badge", "Text card and card stack"), "Style guide page" and "Testing Decisions".
- `.scratch/notes/spec.md`: "Important toggle", "Styling" and "Testing Decisions".
- `docs/ui-behaviour.md`: "Loading". The toggle stays disabled with a spinner while its flag saves.
- `CODING_STANDARDS.md`: "Structure", "Naming", "Styling and accessibility", "Tests" and "Comments". No `z-index`, sticky or fixed position, `isolation` or `view-transition-name` changes.
- ADR 0001 to 0004 and `GLOSSARY.md` weren't opened: no feature boundary, request, library or term changes.

No request is added or changed, so there is no "Failure outcomes" table.

Chosen by Claude while implementing, during a run without the **User**:

- The badge on its own line stands at the line's start, under the date, and not at the right as beside the buttons.
- The date's first line is level with the buttons' icons however many lines it takes, so it doesn't move either when the badge comes or goes. A date of two or more lines leaves 5px more room above the text than before.
- When the answer adds "· updated …", the date can take more lines on a phone. The text below then moves down at once, as it did before; the ticket asks for a slide only for the badge's line.
- The badge's wrapper in `shared/ui` is now called `AppearingBadge`, because its slide is worked out from a badge's height.
- The style guide's "Badge that comes and goes" is now shown inside the narrow card, instead of on its own.

The **User** agreed (2026-12-30) that with reduced motion, unmarking a **Note** on a phone moves the text up in one step once the badge has faded out (300 ms), as a stack's cards do. Moving it at the press would put the text over the fading badge.

The **User** agreed (2026-12-31) that below 19.5rem, where the text is large for the window, the date stands under the buttons instead of wrapping beside them: at 24px text in a 320px window on a touch screen it was drawn underneath the flag button. The buttons stay in the corner. This replaces "The date wraps beside them" only at that size.
