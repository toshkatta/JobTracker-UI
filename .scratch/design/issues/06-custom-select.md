# 06: A select whose list matches the design

**What to build:** Replace the shared `Select`'s native `<select>` with a custom select on Base UI, so the open list of options is styled with the tokens instead of drawn by the browser, and is revealed option by option. Scrollbars across the app get the design's look too. **Status** options can show their badge, in the list and in the closed trigger. Also add the shared popup container that lets select lists and tooltips render inside an open modal. See the parent spec, `.scratch/design/spec.md` (Select, Motion, Focus and states) and ADR 0004.

**Blocked by:** None

**Status:** ready-for-agent

- [ ] `@base-ui/react` added as a dependency (`npm install`, not `npm ci`, on this disk); features never import it, only `shared/ui` does
- [ ] A shared popup container: a context that defaults to `document.body` and that the shared modal (job-applications ticket 04) will provide with its `<dialog>`; the select's list (and later the tooltip) portals into it
- [ ] `Select` keeps its `Field` frame (label, hint, error, `aria-invalid`, `aria-describedby`, disabled) and its look when closed, with the chevron; it takes a list of options (value, text, optional content shown beside the text) and a controlled value with a change handler, and works with React Hook Form through a `Controller`; it submits its value under its `name`
- [ ] The trigger shows the chosen option the same way the list does (its badge for a **Status**); an optional placeholder shows muted in the trigger only and is never an option
- [ ] The list opens below the trigger, not over it (Base UI's `alignItemWithTrigger` off), flips above when there's no room, is at least as wide as the trigger, is at most `min(20rem, 50dvh)` tall (a new token) and no taller than the space available on that side, scrolls beyond that, and has the floating-layer look: popup shadow, 8px radius, alt surface and border in the dark theme
- [ ] Options: alt surface when highlighted (hover or arrow keys), `--color-accent-soft` and a check mark when selected; the order never changes, and the list opens scrolled so the selected option is at the top of the view
- [ ] Keyboard: Enter, Space or ↓ opens it; typing jumps to a match; Enter picks and closes; Escape closes only the list and keeps focus on the trigger; Enter never submits the form
- [ ] Opening animation, in plain CSS on Base UI's open and starting-style attributes: the list is laid out at full size and full width, fades in over the first ~100ms, and a `clip-path` uncovers it from the trigger's edge (upward when it opens above) over `--duration-reveal` (new token, 250ms); the options never reflow
- [ ] Each visible option fades in and slides about 4px into place as the edge reaches it (its delay from its position in the visible area, measured once on open); options out of view get no animation
- [ ] Options look plain while the list grows; the highlight and the selected soft accent fade in (~100ms) when the reveal ends, or at once on a key press or hover mid-reveal; keyboard input works from the first frame
- [ ] Closing: a `--duration-fast` fade of the whole list, no collapse
- [ ] With `prefers-reduced-motion`: the list only fades in and out, no reveal, no staggered options
- [ ] App-wide scrollbars in `src/app/styles/base.css`: thin, a rounded thumb in the border colour that turns muted on hover, a transparent track, both themes; `scrollbar-width` and `scrollbar-color`, plus `::-webkit-scrollbar` rules for browsers without them
- [ ] The style guide's select section shows it empty with a placeholder, filled, with options carrying a badge, with a hint, invalid and disabled, in both themes
- [ ] Route-level browser tests cover: the label names the trigger; it opens by keyboard and by mouse; picking an option updates the trigger and closes the list; Escape closes the list and focus stays on the trigger; the placeholder isn't an option; the selected option is marked selected, keeps its place in the order and is in view when the list opens; the existing `style-guide-fields` select test still passes or is updated to the new roles
