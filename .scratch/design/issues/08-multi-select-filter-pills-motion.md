# 08: A multi-select filter, removable filter pills and smooth filter changes

**What to build:** The building blocks `job-applications/08` needs to filter by several **Statuses**, and a smooth look for every filter change. A multi-select opens a popover of checkboxes with Clear, Cancel and Apply buttons, and only Apply changes anything. The applied-filters line groups its pills by filter, gives each pill a tone and icon, and lets each be removed on its own with a ✕. Adding a filter, removing one and clearing them all animate instead of jumping: the pills fade in and out, the others slide to their places, and the line and the content below it grow, shrink or wrap smoothly. Today's one-**Status** filter on the list gets the new pills and the motion right away. See the parent spec, `.scratch/design/spec.md` (Multi-select, Applied filters, Motion), and ADR 0004.

**Blocked by:** none (`job-applications/03`, which added the toolbar and the applied-filters line, is done)

**Status:** done

Decided with the **User** while planning `job-applications/08` (2026-12-15), as answers to a numbered list of questions; the answers are quoted under `## Comments`.

## Written rules this changes

- The design spec's Approach says "Other building blocks stay plain HTML" beside the select and the tooltip on Base UI: the multi-select's popover is Base UI's too. ADR 0004 gets a line saying so. (The spec is updated in this ticket's planning pull request; the ADR is a criterion below.)
- `docs/ui-behaviour.md` says animations are plain CSS: view transitions are the browser's own, started by one router option and styled in plain CSS, so the rule stands. A line in the spec's Motion says how filter changes animate.

## Acceptance criteria

Multi-select (`shared/ui`, domain-free):

- [x] A `MultiSelect` whose trigger looks like the `Select`'s (the field frame, a label above, a chevron, `--toolbar-field-width` wide in a toolbar). It reads the placeholder ("All statuses") with nothing chosen, the one option's text with one, and a count with several ("2 statuses", the wording passed in by the feature)
- [x] Pressing the trigger opens a Base UI Popover in the floating-layer look, placed like the `Select`'s list, holding one shared `Checkbox` per option (with the option's content beside its text, as the **Status** options carry their badge icon) and, at the bottom, ghost "Clear" and secondary "Cancel" buttons and a primary "Apply"
- [x] Ticking only changes a draft. **Apply** hands the feature the ticked values in the options' order and closes the popover; **Cancel**, Escape and clicking outside throw the draft away and close it; **Clear** unticks every box in the draft and applies nothing. Reopening starts from what's applied, and the trigger always shows what's applied, never the draft. Ticking all of them is a choice like any other, never turned into "nothing chosen"
- [x] Opening moves focus to the first checkbox, and closing returns it to the trigger; Tab moves through the checkboxes and buttons, and Space ticks
- [x] The popover animates like the `Select`'s list, and only fades with reduced motion
- [x] ADR 0004 says the multi-select's popover is built on Base UI too

Applied filters (`shared/ui`, domain-free):

- [x] The line groups the pills by filter, naming each group once ("Status:"), in the order the feature passes the groups (the toolbar's order). Within a group the pills keep the order they are passed, never the order they were added
- [x] A pill takes a tone and an optional icon from the feature, looking like a `Badge` with a ✕ button at its end, named "Remove <value>" ("Remove Interview"), with its label as its tooltip
- [x] Pressing a ✕ asks the feature to remove that value. Focus then moves to the next pill's ✕, or the previous one if it was the last; when it was the only pill and the line closes, it moves to an element the feature names (the filter's trigger)
- [x] The ghost "Clear filters" button stays at the end of the line, wrapping with the pills

Motion:

- [x] Filter changes start a view transition: the navigations that change a filter (Apply, a pill's ✕, "Clear filters" on the line and in the filtered-empty state) pass the router's `viewTransition` option. Paging and sorting don't, and nothing else animates this way
- [x] Each pill and the "Clear filters" button get a `view-transition-name` unique on the page, even with two lines on one page (the style guide), and so do the line and the content below it. An added pill fades and scales in, a removed one fades and scales out, the rest slide to their places, and the line and the content below grow, shrink or wrap smoothly, over `--duration-modal` with the shared ease-out
- [x] With `prefers-reduced-motion`, nothing moves or scales: the pills fade and everything else changes at once
- [x] A browser without view transitions changes at once, as today, with no error
- [x] Checked by eye on the list in Chrome and Firefox, with reduced motion off and on: adding the first filter, adding one more, removing one in the middle of a wrapped line, removing the last, and "Clear filters". A test can't see motion, so this check stands in for one; the ticket records that it was done

The list today (job-applications feature):

- [x] The one-**Status** pill on the list becomes a "Status:" group with that **Status**'s tone and icon and a ✕ that clears it, focusing the **Status** filter's trigger
- [x] The **Status** filter stays a one-choice `Select` until `job-applications/08` switches it to the `MultiSelect`

Style guide and design spec:

- [x] The style guide shows the `MultiSelect` closed with none, one and several chosen, and open; and an applied-filters line with two groups, several toned pills, and buttons to add and remove pills so the motion can be seen there
- [x] Route-level browser tests on the style guide route cover: the multi-select's trigger is named by its label and reads the placeholder, the one name or the count; ticking changes nothing until Apply; Apply reports the ticked values in the options' order and closes; Cancel, Escape and clicking outside discard the draft; Clear unticks every box without applying; reopening shows what's applied; closing returns focus to the trigger. A pill's ✕ is named "Remove <value>"; pressing it removes that pill and focuses the next ✕, or the previous one when it was last; the group name shows once per group
- [x] Route-level browser tests on the list route (MSW) cover: with a **Status** filtered, pressing the pill's ✕ removes the filter from the URL and the request and focuses the **Status** filter's trigger

## Comments

The **User**'s answers while planning `job-applications/08` (2026-12-15):

- On picking in the popover: "it should stay open but I don't like the immediate updates on click, it potentially leads to too many requests, we can have apply, cancel and clear buttons."
- On the pills: "one pill per status, color matched to the status, each pill with an x button and a button next to the filters to clear all filters."
- On the ticket split: "we are also adding buttons, should probably be a design spec."
- On motion: "I would like to have a smooth transition between having no filters and having filters, right now when filters are added the content below them gets pushed down immediately and it is a bit jarring (also the jump up when filters are cleared). At some point filters could go on multiple lines and that should be smooth as well. Filters should also be grouped because I can set a few statuses, then add a salary filter, then add more statuses and if we just display them in the order they were added there would be status filters on both sides of the salary filter. Also adding and removing an individual filter should be smooth as well."
- On how: the **User** preferred no library and no complicated code: "if you can find some simple solution to handle adding and removing filters in a smooth manner, not necessarily what I asked for, with simple css it would be better, if not I guess we can try what you are currently suggesting". Plain CSS can fade a pill in (`@starting-style`) and open or close the line (`grid-template-rows`), but not fade out a pill React has removed, slide the others, or follow the line's height as it wraps, so view transitions it is. If they don't feel right once built, the fallback is that plain-CSS half, and the **User** decides.
- Accepted with the rest of the plan ("the rest are fine", "yes"): a Base UI Popover with checkboxes; the trigger reads "All statuses", the one name or "N statuses"; Clear only empties the draft; ticking all six keeps all six; pills grouped by filter in the toolbar's order, lifecycle order within; "Clear filters" at the end of the line; focus after a ✕ as above; 200 ms with the shared ease-out; only fades with reduced motion.

While implementing (2026-12-16):

- The ticket leaves open how "the content below" the line gets its `view-transition-name`; chose a new shared building block, `FilteredContent`, that wraps everything under the line (the cards, the empty and error states, pagination), and added it to the spec. A pill is a `Badge` with a new optional `action` at its end (also in the spec).
- The ticket leaves open when focus moves after a ✕; chose to move it before the feature removes the value, so it never falls back to the page while the navigation runs.
- The style guide's applied-filters demo doesn't navigate, so it starts its own view transitions through `shared/ui/viewTransition.ts`, the module that owns the API.
- Playwright's bundled Chromium (Chrome for Testing 159.0.8154.6) crashed the test page on every view transition, while system Chrome 159.0.8154.58 (CI's) ran the same tests. Asked how local runs should handle it, the **User** chose "Upgrade Playwright": 1.66.0 bundles Chromium 160, and the suite passes on it.
- Asked whether the style guide's "open" multi-select should render already open, the **User** chose "Press to open": the states are shown closed and open by pressing a trigger, as the `Select`'s are.
- The check by eye in Chrome and Firefox is the **User**'s, in review: a test can't see motion, and neither can the agent. Its criterion stays unticked until they record it here.

- 2026-12-19, after merge: the **User** did the check by eye: "it's ok, just tick the box, I checked". Since `retro/design-08`, local runs and CI both test in the installed Chrome, so the "Upgrade Playwright" choice above no longer decides which browser runs the tests.
