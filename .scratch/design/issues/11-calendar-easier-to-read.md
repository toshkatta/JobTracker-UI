# 11: The calendar is easier to read and fits a small phone

**What to build:** The calendar's week starts on Monday, the day just picked stays readable, what can be picked looks it, and nothing is cut off at 320px.

**Blocked by:** `job-applications/25` (A typed date is never saved as another day), which changes the same field

**Status:** ready-for-agent

## Today

Seen and measured in the running app (2026-12-30):

- The picked day under the pointer is white on pale grey (about 1.1:1), and in the dark theme nearly black on dark grey (about 1.25:1): the hover's background covers the selection's, and the text keeps its colour.
- The week starts on Sunday.
- A day of the month before looks as faded as one that can't be picked (2.3:1), though it can be.
- The month's name sits 10px lower than the arrows beside it.
- Just after midnight only 00:00 can be picked, and the time list's fading edge covers part of it.
- The calendar is 325px wide. At 350px it ends 1px from the window's edge, and at 320px 29px of the times are cut off.
- In the **Status** list, not the calendar: with the arrow keys the option has an outline whose sides are cut off.

## Decisions

- The picked day and time keep the accent under the pointer, in its hover shade.
- A pickable day outside the month has the muted text colour at full strength; only what can't be picked is faded.
- The time list fades an edge only when there is more to scroll to on that side.
- On a narrow window the calendar's days get narrower first. If it still doesn't fit, it moves towards the window's start.
- The highlight background alone marks a select's option; it gets no outline.

## Written rules this changes

- `.scratch/design/spec.md`, "Date-time field": the fading edges, and the week's first day, which it doesn't name; and "aligned with its start", on a narrow window.

## Acceptance criteria

- [ ] As decided, in both themes, in the single field and in a range, where the days between the ends keep their band
- [ ] The picked day is readable (4.5:1) at rest, under the pointer and with keyboard focus
- [ ] The week starts on Monday in every calendar
- [ ] The month's name and the arrows are centred on one line
- [ ] At 350px and 320px the whole calendar is inside the window with a margin, also when it opens above the field
- [ ] The calendar still doesn't grow or move while open (`job-applications/05`)
- [ ] The style guide shows it; the design spec says so
- [ ] Browser tests: the first column is Monday; at 320px the calendar is inside the window

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through.
