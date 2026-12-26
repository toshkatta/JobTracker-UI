# 09: A date-time range field, a "More filters" button and the filters modal's layout

**What to build:** The building blocks for the list's filters that don't fit in the toolbar. A date-time range field picks a "From" and a "To" in whole hours, or a named preset instead, and never lets "To" come before "From". A "More filters" button says how many of the filters behind it are set. The filters modal lays out a short form of such fields with the same Clear, Cancel and Apply buttons as the multi-select's popover. See the parent spec, `.scratch/design/spec.md` (Date-time range field, More filters button, Filters modal), and `docs/ui-behaviour.md` ("Modals and forms").

**Blocked by:** `design/08` (A multi-select filter, removable filter pills and smooth filter changes), `job-applications/04` (Delete a job application (introduces the shared modal)), `job-applications/05` (Create a job application in a modal (introduces the shared form behaviour))

**Status:** done

Decided with the **User** while planning the list's other filters (2026-12-15); their answers are quoted under `## Comments`.

## Written rules this changes

- `docs/ui-behaviour.md`, "Modals and forms": a form modal with unsaved changes asks before discarding them. The filters modal is the one exception and closes without asking, as the multi-select's popover does. The rule gets that line in this ticket's planning pull request.
- `.scratch/design/spec.md`, "Icons": "A toggle swaps its label rather than using `aria-pressed`". It now covers icon-only toggles; a preset has visible text and uses `aria-pressed` (the **User**'s answer under `## Comments`).

## Acceptance criteria

Date-time range field (`shared/ui`, domain-free):

- [x] Two shared date-time fields side by side, labelled "From" and "To" under one group label ("Applied On"), stacking on narrow screens. Each is optional and shows the app's `d MMM yyyy, HH:mm` format in the browser's time zone
- [x] The time list steps in whole hours (`timeIntervals` 60), and any minute can still be typed. Neither end has a "not later than now" limit
- [x] The "To" picker can't pick a moment before "From" (`selectsStart`/`selectsEnd`, `minDate` and a time filter on the "From" day), and the field's own check refuses a typed one with "Must be on or after the start." under "To"; equal ends are allowed. react-datepicker drops a typed day outside `minDate` without telling the form, so the range field builds on `DateTimeField`, which passes typed dates through (found in `job-applications/05`)
- [x] The "From" picker can't pick a moment after "To", in the same way (added in the pull request's review, see `## Comments`)
- [x] An optional row of presets above the fields, as toggle buttons passed in by the feature ("Last 7 days"); one can be on at a time. Picking a preset clears both dates and marks it pressed; typing or picking a date turns the preset off; pressing the pressed preset turns it off
- [x] It works with React Hook Form through a `Controller`, with the shared label, hint, error and disabled states

More filters button (`shared/ui`):

- [x] A secondary button with the `SlidersHorizontal` icon, "More filters", and when some of its filters are set, a count after a separator ("More filters · 2") whose accessible name is "More filters, 2 set". It sits at the end of the toolbar, after the control groups

Filters modal layout:

- [x] A form modal on the shared modal and form behaviour, titled "Filters", with its fields stacked and ghost "Clear", secondary "Cancel" and primary "Apply" in its footer. Clear empties the draft's fields and applies nothing; Cancel, Escape and the close button discard the draft and close without the discard confirmation; Apply submits through the form's validation, so a range field's error keeps the modal open with focus on the field in error. Fills the screen on phones, like the other form modals
- [x] A popup inside it (the date picker) renders inside its `<dialog>`, positioned against the window (fixed) so the dialog neither scrolls nor clips it, and Escape closes the popup first, as `docs/ui-behaviour.md` says

Style guide and design spec:

- [x] The style guide shows the range field empty, with both ends, with only one, with a preset on, with the "To" error, and disabled; the "More filters" button with no count and with one; and a filters modal with two range fields, opened from a button
- [x] The design spec's entries match what was built
- [x] Route-level browser tests on the style guide route cover: the range field's ends are named "From" and "To" in their group; the time list offers whole hours; the "To" picker greys out days before "From", and the "From" picker days after "To"; a typed "To" on a day before "From" (not only an earlier time on the same day, which `minDate` lets through) shows the error on Apply and keeps the modal open; equal ends are accepted; a preset turns the dates off and a date turns the preset off; the button's name carries the count; Clear empties the draft without applying; Cancel and Escape close without asking even with changes; a calendar opened in the filters modal is fully visible (`toBeInViewport({ ratio: 1 })`)

## Comments

The **User**'s answers while planning the list's other filters (2026-12-15):

- On the fields: "I would like date and time in a date picker with 1 hour intervals."
- On presets: "we can add a few presets."
- On ranges that can't work: "I think the base ui datepicker does not allow it by default but it's a good idea to check ourselves as well." (The date picker is `react-datepicker`, not Base UI; its `selectsStart`/`selectsEnd` and `minDate` block it in the picker, and the form's own check covers typing.)
- Accepted ("yes to all of them", "the rest yes"): "More filters" opening a modal blocked by `job-applications/04`; the button showing a count; From and To both included to the minute; any minute typeable; no presets frozen to dates (they stay relative); the modal's Clear only emptying its own fields; closing with an unapplied draft without asking, as an exception to the modal rule.
- The filters modal was first planned in the URL (`dialog=filters`), as a modal that represents a place in the app: "we can keep the url param but also unify all modals behaviour so the current modal should also be there". In `job-applications/05` the **User** dropped modal state from the URL for every modal: "drop it entirely and update the docs and tickets".

The **User**'s answers before the code (2026-12-26), each picked from options:

- A pressed preset against the spec's "rather than using `aria-pressed`": "Presets use aria-pressed", with the spec's sentence narrowed to icon-only toggles.
- How a pressed preset looks: "Soft accent fill and border".
- The error's wording: "Add the full stop", as the other field errors have.

Left open by the ticket and the spec, and chosen while building: the days between the ends show as a soft accent band in the calendar, in place of the library's blue; and picking the day "From" is on, while "To" has an earlier time or none, which would give a moment before "From", gives "From" itself.

From the **User**'s review of the pull request (2026-12-26): "I can set both dates to Dec 15 2026 and the from date can be at 6:00 and the to date can be at 0:00". With "To" set first, the "From" calendar didn't look at it. Picked from options: "Block it in "From" too", so days and times after "To" are greyed out in "From", and picking the day "To" is on, at a later time, gives "To" itself.

And then: "I can use backspace in the input to delete the time in the from date then type a later time, hit Enter and it looks fine". The error now shows under "To" once a typed date is finished (Enter with the calendar open, or leaving the field), without waiting for Apply. Not while typing, because half a date can already read as one.

Asked whether Enter that closes the calendar should keep the focus in the field, so a second Enter applies the filters: "yes". This holds for every date-time field, the job application form's **Applied On** included.

Asked whether Enter should leave an empty date field empty, where the picker filled in the current date and time: "sure".

From the review too: "can you put a calendar icon in the datetime inputs?" It leads the input, where a text field's icon sits.
