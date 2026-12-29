# 20: Apply always within reach in the filters modal

**What to build:** A form modal's buttons stay at its bottom while its fields scroll, and on a phone the filters' presets fit on one line with shorter labels.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Today

Measured in the running app (2026-12-29):

- At 1280×720 the filters modal's content is 734px tall in 680px, so Apply is cut off at its edge.
- At 350×740 its content is 1276px tall, so choosing "Last 7 days" means scrolling over 500px to reach Apply.
- The presets go one per row at 350px, because their labels don't fit on one line.
- At 350px Clear, Cancel and Apply go one per row: on one line they need 311px and have 302px.
- A failed save's message is above the fields. With the create form scrolled down in a 350×450 window, it appeared out of sight.
- An empty date-time field shows only a calendar icon, not that a date can be typed or how.

## Decisions

- The buttons stay in view in every form modal, not only this one, because they share it. A thin line sets them off from the fields.
- In the filters modal Clear, Cancel and Apply stay on one line on a phone, with less padding at their sides, as in the picture the **User** chose. A form modal's two buttons with a long label may still go one per row.
- Short preset labels: "7 days", "30 days", "3 months" for **Applied On**, "> 1 week", "> 2 weeks", "> 1 month" for **Last Updated**. When either range's full labels don't fit on one line, both ranges use the short ones, three equal buttons on one line. Tried at 320px and 350px: they fit.
- The full label stays the button's accessible name, and the applied filter's pill always shows it in full.
- An empty date-time field shows the example "2 Dec 2026, 09:30" as its placeholder, in every form that has one.

## Written rules this changes

- `.scratch/design/spec.md`, "Button row": presets go one per row when they don't fit. "Form modal" and "Filters modal": where the buttons are. "Date-time field": the placeholder.

## Acceptance criteria

- [ ] In every form modal the buttons are in view at any scroll position, in windows down to 350×450, in both themes
- [ ] At 350px and 320px the filters modal's three buttons are on one line
- [ ] A loading button still keeps its width and has room for its spinner
- [ ] A form-level error is in view when it appears, wherever the fields were scrolled to
- [ ] Tab never leaves the focused field hidden behind the buttons, and neither does a failed Apply, which moves focus to the first invalid field
- [ ] A select's list and the calendar open over the buttons, never under them
- [ ] A form modal whose content fits looks as it does now, apart from the line: on a phone too, its buttons are right under the fields
- [ ] The presets as decided, with no jump between the two sets of labels when the modal opens
- [ ] The placeholder fits its field at 350px and in the modal's two columns (tried: it does)
- [ ] The style guide shows a form modal that scrolls; the design spec says so
- [ ] Browser tests: at 350×740 Apply is in view when the modal opens and after scrolling; a field reached with Tab isn't covered; at 350px the three presets are on one line and are still found by their full names; the pill reads "Last 7 days"; in a 350×450 window, a create that fails with a 500 shows its message in view

## Comments

From a design critique of the list (2026-12-29), whose findings the **User** went through one by one. Of three pictures of the presets they chose the short labels on one line, for phones only (2026-12-29).

The **User** agreed that every form modal keeps its buttons in view, not only the filters (2026-12-29).
