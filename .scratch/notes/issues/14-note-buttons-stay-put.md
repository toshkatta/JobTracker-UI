# 14: A Note's buttons stay where they are on a phone

**What to build:** On a narrow screen a **Note**'s three buttons are always at the top right of its card, whether or not it is important.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Today

Measured at 350px (2026-12-30): on an important **Note** the badge and the buttons wrap onto a second line and start at its left, so the buttons end 52px further left than on the other cards. Pressing "Mark as important" moved the button from under the finger, from (207, 544) to (155, 568), and once more when "· updated …" appeared.

## Decisions

- The buttons stay at the end of the card's first line. The date wraps beside them, and when the badge doesn't fit there, it goes on a line of its own under the date.
- On wide cards nothing changes.

## Written rules this changes

- `.scratch/design/spec.md`, "Text card and card stack": where the badge and the buttons sit when the card is narrow.

## Acceptance criteria

- [ ] On cards with and without the badge, and with and without "updated", the buttons are at the same place from the card's top right corner, at 350px and at 320px
- [ ] Marking and unmarking a **Note** doesn't move its buttons; the text below slides as the badge's line comes and goes, and with reduced motion moves at once
- [ ] The badge still animates as the design spec's "Badge that comes and goes" says
- [ ] The style guide shows a narrow card; the design spec says so
- [ ] Browser test at 350px: the toggle is at the same place before and after it is pressed, and after the answer

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through.
