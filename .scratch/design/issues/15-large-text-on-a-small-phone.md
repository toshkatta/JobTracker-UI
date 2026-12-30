# 15: Job Applications fit a small phone with large text

**What to build:** A **User** who has set larger text in their browser can read their **Job Applications** on a small phone: the list doesn't scroll sideways, and a company's name isn't broken inside a word.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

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

- [ ] The list doesn't scroll sideways at 24px in windows of 320, 350 and 360px, with a mouse and on a touch screen, on a page in the middle of several and sorted by **Last Updated**, and no option in "Sort by" is cut off
- [ ] No word of a company's name is broken on any of the demo list's three pages, at 20px in windows of 320 and 350px, at 22px in 375px, and at 24px in 320, 360 and 414px. A word longer than the card still breaks, as `job-applications/17` decided, and the important flag still never stands alone
- [ ] The same in the detail page's panel, where a name wider than the panel itself still breaks
- [ ] The card's skeleton is as tall as a card whose company and position fit on one line, there too
- [ ] With 16px text nothing changes, at 320, 350 and 1280px
- [ ] The look is checked by eye in both themes with `npm run screenshot -- / --demo --text-size 24 --touch`, at `--width 320` and `--width 360`, and on a detail page
- [ ] Both specs say so
- [ ] Browser tests at 24px in a 320px window. On the list, on page 2 of 3 and sorted by **Last Updated**, with a mouse and with `emulateTouchScreen`: the page is no wider than the window and no text in "Sort by" is cut off. A card's badge is below its company, and so is the panel's on the detail page. The skeleton's height test in `cardLayout.test.tsx` runs there too
- [ ] The tests set the browser's own text size. `setTextSize` in `toolbar.test.tsx` can't be used: it changes only the root element, which media queries don't follow. A new helper does it, for example with the `Page.setFontSizes` command `npm run screenshot` uses, and puts the size back when the test ends, because test files share a page

## Comments

The sideways scrolling was found by a reviewer during `job-applications/19`, and the **User** asked for this ticket (2026-12-30). The broken names were found while measuring it. It sends no new kind of request, so it has no "Failure outcomes" table.

Chosen by Claude while planning, for the **User** to change in the review: the breakpoint, where the badge and "Page X of Y" go, the missing gap in "Sort by", and leaving 200% out.

The layout was tried in the running app as styles added in the browser, at 16, 20, 22 and 24px in windows of 320 to 414px, on the list's three pages and on the detail page of "Delivery Hero": nothing was too wide and no name was broken. The skeleton wasn't tried. Its title block takes its width from being beside the badge, so it may need a width of its own once they are stacked.

The search box's "Company or position" is cut off at 24px in a 320px window. Its label still says "Search", so it stays.
