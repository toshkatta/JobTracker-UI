# 15: Job Applications fit a small phone with large text

**What to build:** A **User** who has set larger text in their browser can read their **Job Applications** on a small phone: the list doesn't scroll sideways, and a company's name isn't broken inside a word.

**Blocked by:** None (can start immediately)

**Status:** done

## Today

Measured in the running app with the demo data, on an emulated touch screen unless it says otherwise (2026-12-30). The browser's usual text size is 16px; 24px is 150%.

- **The list scrolls sideways.** At 24px its content is 362px wide (370px with a mouse) in windows of 320, 350 and 360px; it fits at 375px. In a 320px window it fits at 20px, and at 22px it is 332px wide (340px with a mouse).
- **What is too wide** at 24px, with 272px of room in a 320px window: the pager (338px), "New job application" (284px) and "Sort by" with its button (278px, and more with a longer option).
- **It isn't new**: before the tickets of 2026-12-30 the content was 404px wide.
- **Names break inside a word** beside the **Status** badge. "Booking.com" does at 20px in windows of 320 to 375px, and at 24px even at 414px. "Siemens" and "JetBrains" do at 20px in a 320px window and at 22px in a 375px one. At 16px in a 320px window none does.
- **In the detail page's panel** it is worse, because its title is larger: at 24px in a 320px window "Delivery" takes seven lines.
- With only the sideways scrolling fixed, the list's names get worse too ("Delivery" on five lines), because the wide page is what gives the cards their room.
- Login and the detail page don't scroll sideways at 24px in a 320px window. The modals weren't measured.

## Decisions

- One breakpoint in `rem`, 19.5rem, for all of these. A `rem` in a media query follows the browser's text size, so it holds only where text is large for the window: 320px is 20rem at 16px text and 13.3rem at 24px. Nothing changes for a **User** with the usual text size in a window of 320px or more.
- Below it:
  - **Badge**: the **Status** badge stands under the company, at the start, instead of beside it, on the cards and in the detail page's panel.
  - **Pager**: "Page X of Y" stands centred on a line of its own above the four buttons.
  - **"New job application"** has less padding at its sides, `--space-2`, as "More filters" has below 640px.
  - **"Sort by"**: the field has `--space-2` at its sides and less room before its chevron, and there is no gap between it and its button, as between the pager's buttons on touch. All of it is needed for "Last Updated" to fit whole at 24px in a 320px window.
- The other fields of the toolbar, the selects in forms and every other button keep their padding.
- Text up to 24px in windows from 320px. At 32px (200%) more is too wide, the header included, and that stays out of this ticket.

## Written rules this changes

- `.scratch/design/spec.md`: "Breakpoints", "Summary card" (the badge is in the top-right corner), "Pagination", "Page title action", "Toolbar and control group" and "Select" (its trigger looks like the other fields).
- `.scratch/job-applications/spec.md`, "Cards": the badge is beside the company.

## Acceptance criteria

- [x] The list doesn't scroll sideways at 24px in windows of 320, 350 and 360px, with a mouse and on a touch screen, on a page in the middle of several and sorted by **Last Updated**, and no option in "Sort by" is cut off
- [x] No word of a company's name is broken on any of the demo list's three pages, at 20px in windows of 320 and 350px, at 22px in 375px, and at 24px in 320, 360 and 414px. A word longer than the card still breaks, as `job-applications/17` decided, and the important flag still never stands alone
- [x] The same in the detail page's panel, where a name wider than the panel itself still breaks
- [x] The card's skeleton is as tall as a card whose company and position fit on one line, there too
- [x] With 16px text nothing changes, at 320, 350 and 1280px
- [x] The look is checked by eye in both themes with `npm run screenshot -- / --demo --text-size 24 --touch`, at `--width 320` and `--width 360`, and on a detail page
- [x] Both specs say so
- [x] Browser tests at 24px in a 320px window. On the list, on page 2 of 3 and sorted by **Last Updated**, with a mouse and with `emulateTouchScreen`: the page is no wider than the window and no text in "Sort by" is cut off. A card's badge is below its company, and so is the panel's on the detail page. The skeleton's height test in `cardLayout.test.tsx` runs there too
- [x] The tests set the browser's own text size. `setTextSize` in `toolbar.test.tsx` can't be used: it changes only the root element, which media queries don't follow. A new helper does it, for example with the `Page.setFontSizes` command `npm run screenshot` uses, and puts the size back when the test ends, because test files share a page

## Comments

The sideways scrolling was found by a reviewer during `job-applications/19`, and the **User** asked for this ticket (2026-12-30). The broken names were found while measuring it. It sends no new kind of request, so it has no "Failure outcomes" table.

Chosen by Claude while planning, for the **User** to change in the review: the breakpoint, where the badge and "Page X of Y" go, the missing gap in "Sort by", and leaving 200% out.

The layout was tried in the running app as styles added in the browser, at 16, 20, 22 and 24px in windows of 320 to 414px, on the list's three pages and on the detail page of "Delivery Hero": nothing was too wide and no name was broken. The skeleton wasn't tried. Its title block takes its width from being beside the badge, so it may need a width of its own once they are stacked.

The search box's "Company or position" is cut off at 24px in a 320px window. Its label still says "Search", so it stays.

Compared with the written rules before coding (Claude, 2026-12-30): no conflicts beyond the lines the ticket names. Opened:

- `.scratch/design/spec.md`: "Type", "Spacing, shape and depth", "Motion", "Layout", "Shared building blocks" and "Testing Decisions" (no fixed number of pixels: the tests compare positions and sizes).
- `.scratch/job-applications/spec.md`: its lines on cards, skeletons, sorting and paging, "Cards" and "States" among them.
- `docs/ui-behaviour.md`, `CODING_STANDARDS.md` and `docs/testing.md`: all of them. No `z-index`, sticky or fixed position, `isolation` or `view-transition-name` is added.
- `GLOSSARY.md` and ADR 0001 to 0004: searched for badge, text size, narrow and breakpoint, with nothing found, and not read further: no term, feature boundary, session or request changes.

Found while implementing: at 24px in a 320px window a card's labelled values wrap too ("Applied On" above its date), so stacking the badge alone left the skeleton 72px shorter than its card. The skeleton now holds each value's label and a sample value, unseen, and wraps where they do.

Run in the running app with the demo data after the change (2026-12-30):

- Nothing is too wide, no name is broken and no "Sort by" text is cut off, with a mouse and on a touch screen, on the list's three pages at every size the criteria name, and with a mouse beside a 10px scrollbar too.
- In the panel only "Booking.com" breaks, at 24px in a 320px window: it is 229px wide in 210px of room, so wider than the panel. It also breaks there at 16px, as before this ticket.
- At 16px, the list, the detail page and the skeletons are identical pixel for pixel to `main` in windows of 320, 350 and 1280px; the first two were compared with a mouse and on a touch screen.
- With no **Job Applications**, the page scrolled sideways by 38px at 24px in a 320px window, because of the empty state's own "New job application". The review found it; it fits now.
- Undoing each line of the new styles for the pager, "New job application" and "Sort by" on its own, in the browser at 24px in a 320px window, breaks something the browser tests check. Too wide a "Sort by" or title button doesn't scroll the page, because it first takes the space at the page's side, so the test checks that space too.

Decided by the **User** in the review (2026-12-30):

1. **Skeleton**: at 24px in a 360px window "24 Nov 2026" goes under its label and "2 Dec 2026" doesn't, so the cards themselves differ in height. The skeleton is as tall as one with the longer date, and 36px taller than one with the shorter. Accepted.
2. **Empty state**: "New job application" there wraps onto two lines at 24px in a 320px window, because even with `--space-2` at its sides (260px) it is wider than the room in the dashed box (222px). Accepted.
3. **Date-range pill**: a filter pill with both ends of a date range ("Applied On: 1 Nov 2026, 10:00 – 10 Dec 2026, 17:00") made the list scroll sideways, by 166px at 24px and by 5px at 16px in a 320px window. "Today" didn't mention it. The **User** asked for the fix in this ticket, knowing the pill was too wide at 16px too.

How the pill is fixed was chosen by Claude: a pill wider than a whole line wraps its text, at any text size, and breaks after the dash. So "With 16px text nothing changes" has the one exception the fix is for: that pill in a 320px window. In windows of 350 and 1280px every pill kept its size at 16px (measured before and after, with every kind of filter set).
