# 27: The detail page says at a glance which record it is

**What to build:** The company stands out as the page's title, and on a tablet the details are easier to read across.

**Blocked by:** 17 (Cards in a row line up)

**Status:** done

## Today

Measured in the running app (2026-12-30): the company, the page's main heading, is 18px semibold, the same as "Notes (3)" beside it. At 800px a detail's label and value are about 500px apart.

## Decisions

- As the page's heading the company is 24/32 and the position has the body text's colour. The list's cards stay as they are.
- From 640px to 1023px, where the panel is as wide as the page, its details stand in two columns.
- Changing the **Status** from its badge was offered and turned down.

## Written rules this changes

- `.scratch/design/spec.md`, "Summary card": the heading's size, and the two columns.

## Acceptance criteria

- [x] The heading and the details as decided, in both themes, at 1280px, 800px, 640px and 350px
- [x] A company and a position of 100 characters each wrap, and the badge stays whole
- [x] The panel still fits beside the **Notes** and sticks as today
- [x] The design spec says so
- [x] Browser test: the company's heading is larger than the "Notes" one; at 800px two details share a line, at 1280px none do

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through.

Compared with the written rules before coding (Claude, 2026-12-30), no conflicts beyond the section this ticket names. Opened:

- `.scratch/design/spec.md`: "Type" (24/32 is on the scale), "Layout" (the 640px and 1024px breakpoints), "Card actions", "Summary card", "Section" (the "Notes" heading, 18/28), "Style guide page" and "Testing Decisions".
- `.scratch/job-applications/spec.md`: "Cards", "Detail page" and "Testing Decisions".
- `CODING_STANDARDS.md`: "Structure", "Naming", "Styling and accessibility" and "Tests". `docs/ui-behaviour.md`: read, and nothing in it is about this layout.
- Not opened: `GLOSSARY.md` and the ADRs, because no word, session, API origin or library changes. ADR 0001's rule is the one "Structure" repeats: the shared summary learns nothing about **Job Applications**. The notes spec was only searched for headings and panels: how **Notes** look and behave stays the same.

Sends no request, so there is no "Failure outcomes" table.

Chosen by Claude while implementing, during a run without the **User**:

- The two columns fill row by row, in the order the details had: **Applied On** and salary, then created and updated.
- The larger title and the two columns come with being the page's heading, not from a separate option, so a list card can't get them.
- The style guide shows this form of the summary too, as the design spec asks for every building block. That page, which only development builds have, now holds a second main heading.
