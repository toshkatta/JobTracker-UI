# 27: The detail page says at a glance which record it is

**What to build:** The company stands out as the page's title, and on a tablet the details are easier to read across.

**Blocked by:** 17 (Cards in a row line up)

**Status:** ready-for-agent

## Today

Measured in the running app (2026-12-30): the company, the page's main heading, is 18px semibold, the same as "Notes (3)" beside it. At 800px a detail's label and value are about 500px apart.

## Decisions

- As the page's heading the company is 24/32 and the position has the body text's colour. The list's cards stay as they are.
- From 640px to 1023px, where the panel is as wide as the page, its details stand in two columns.
- Changing the **Status** from its badge was offered and turned down.

## Written rules this changes

- `.scratch/design/spec.md`, "Summary card": the heading's size, and the two columns.

## Acceptance criteria

- [ ] The heading and the details as decided, in both themes, at 1280px, 800px, 640px and 350px
- [ ] A company and a position of 100 characters each wrap, and the badge stays whole
- [ ] The panel still fits beside the **Notes** and sticks as today
- [ ] The design spec says so
- [ ] Browser test: the company's heading is larger than the "Notes" one; at 800px two details share a line, at 1280px none do

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through.
