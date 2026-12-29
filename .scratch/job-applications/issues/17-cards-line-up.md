# 17: Cards in a row line up

**What to build:** The same detail sits at the same height on every card in a row, and a position wraps only when it is too long for the card. Cards also use the glossary's spelling, "Last Updated".

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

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

- [ ] Every detail row on a card is equally tall, with or without a salary
- [ ] The position uses the card's full width; the company still wraps beside the badge rather than pushing it out
- [ ] When a company or a position in a row of cards does wrap, the same detail still sits at the same height on every card of that row
- [ ] The skeleton keeps the card's shape
- [ ] The detail page's panel, which shares the summary, is checked in both themes and still reads well with a long company and a long position
- [ ] "Last Updated" on the cards and in "Sort by"
- [ ] Both specs say so
- [ ] Browser tests: on the list, with one card with a salary, one without and one whose position wraps, the "Last Updated" rows of one row of cards are at the same height; a position that fits the card's width beside a badge stays on one line

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one. They agreed to both fixes and to one spelling. "Last Updated" rather than "Last updated" because the glossary has it, like "Applied On".
