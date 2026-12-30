# 17: Cards in a row line up

**What to build:** The same detail sits at the same height on every card in a row, and a position wraps only when it is too long for the card. Cards also use the glossary's spelling, "Last Updated".

**Blocked by:** None (can start immediately)

**Status:** done

## Today

Measured in the running app at 1280px and 350px (2026-12-29):

- A row with a salary is 23px tall, one with "not set" 20px, so "Last updated" sits 3px lower on one card than on its neighbour. The amount's box, with its icon centred, makes the line taller.
- The position shares its column with the **Status** badge. At 1280px three of the demo account's first twelve positions wrap, at 350px ten; at the card's full width all of them would fit on one line. A card whose position wraps has its details 24px lower than its neighbours', and the others have empty space at the bottom.
- Cards, the "Sort by" list and the job-applications spec's "Sorting UI" say "Last updated"; the filters modal, its pill and the glossary say "Last Updated".

## Written rules this changes

- `.scratch/job-applications/spec.md`, "Sorting UI", "Formatting" and "Cards": "last updated" as a label becomes "Last Updated". The detail page's "Details updated" stays.
  Its user stories keep "last updated" in running text.
- `.scratch/design/spec.md`, "Summary card": the badge is beside the title alone, the position under both at the card's full width, and the details of the cards in a row line up.

## Acceptance criteria

- [x] Every detail row on a card is equally tall, with or without a salary
- [x] The position uses the card's full width; the company still wraps beside the badge rather than pushing it out
- [x] When a company or a position in a row of cards does wrap, the same detail still sits at the same height on every card of that row
- [x] The skeleton keeps the card's shape
- [x] The detail page's panel, which shares the summary, is checked in both themes and still reads well with a long company and a long position
- [x] "Last Updated" on the cards and in "Sort by"
- [x] Both specs say so
- [x] Browser tests: on the list, with one card with a salary, one without and one whose position wraps, the "Last Updated" rows of one row of cards are at the same height; a position that fits the card's width beside a badge stays on one line

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one. They agreed to both fixes and to one spelling. "Last Updated" rather than "Last updated" because the glossary has it, like "Applied On".

Compared with the written rules before coding (Claude, 2026-12-30), no conflicts beyond the sections this ticket names.

- `.scratch/job-applications/spec.md`: "Sorting UI", "Formatting", "Cards", "Testing Decisions", and stories 2, 6, 7, 35 and 44.
- `.scratch/design/spec.md`: "Type", "Layout", "Skeleton", "Badge", "Card", "Card grid", "Summary card" and "Euro amount".
- `docs/ui-behaviour.md`: "Loading" (skeleton cards on the first load). The rest is about modals, forms, toasts and routes, which this ticket doesn't touch.
- `CODING_STANDARDS.md`: "Structure", "Naming", "Styling and accessibility", "Tests". `GLOSSARY.md`: **Last Updated**.
- ADR 0001 (feature folders): the layout stays in `shared/ui`, which learns nothing about **Statuses**. 0002 to 0004 (the session, the API's origin, Base UI) weren't opened: nothing of theirs changes.

Sends no request, so its failure outcomes stay as they were.

Chosen by Claude while implementing, during a run without the **User**:

- When a name wraps, the details keep to the bottom of the card, so the space a shorter card has left over is above its details, between them and the position. The position itself isn't lined up across a row: it follows its own company.
- A link card's text now reads company, **Status**, position, the order they stand in on the card. It was company, position, **Status**.
- The skeleton was 7px shorter than a card with a salary, so the cards moved a little as they loaded. It now has the same height, and a test holds it there.
- Found on the way: at 350px a company or a position that is one very long word widened its card past the window. It now breaks, and a test holds that too.
